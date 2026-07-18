import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Crew, PlanTier, User, UserRole } from '@/types'
import {
  authenticate,
  changePassword as storeChangePassword,
  ensureDemoAccounts,
  getSessionUser,
  registerAccount,
  requestPasswordReset,
  resetPasswordWithCode,
  setSessionUser,
  updateStoredUser,
} from '@/lib/authStore'
import {
  createCrew as storeCreateCrew,
  getCrew,
  joinCrew as storeJoinCrew,
  leaveCrew as storeLeaveCrew,
  listCrewsForUser,
  regenerateJoinCode,
  setMemberRole,
} from '@/lib/crewStore'
import type { CrewRole } from '@/types'
import { toast } from 'sonner'

interface SignUpInput {
  name: string
  email: string
  company: string
  role: UserRole
  password: string
}

interface AuthContextValue {
  user: User | null
  isAuthenticated: boolean
  ready: boolean
  crews: Crew[]
  activeCrew: Crew | null
  login: (email: string, password: string) => Promise<boolean>
  signUp: (input: SignUpInput) => Promise<boolean>
  logout: () => void
  updateUser: (patch: Partial<User>) => void
  upgradePlan: (plan: PlanTier) => void
  requestReset: (email: string) => Promise<{ ok: boolean; code?: string; message: string }>
  resetPassword: (email: string, code: string, newPassword: string) => Promise<boolean>
  changePassword: (currentPassword: string, newPassword: string) => Promise<boolean>
  createCrew: (input: { name: string; project?: string }) => Crew | null
  joinCrew: (joinCode: string) => boolean
  leaveCrew: (crewId: string) => boolean
  setActiveCrew: (crewId: string | null) => void
  refreshCrews: () => void
  updateMemberRole: (crewId: string, userId: string, role: CrewRole) => boolean
  refreshJoinCode: (crewId: string) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [crews, setCrews] = useState<Crew[]>([])
  const [ready, setReady] = useState(false)

  const refreshCrews = useCallback(() => {
    const session = getSessionUser()
    if (!session) {
      setCrews([])
      return
    }
    // Re-read user for latest crewIds
    const list = listCrewsForUser(session.id)
    setCrews(list)
    // Sync crewIds if drift
    const ids = list.map((c) => c.id)
    if (JSON.stringify(ids.sort()) !== JSON.stringify([...(session.crewIds || [])].sort())) {
      const next = updateStoredUser(session.id, {
        crewIds: ids,
        activeCrewId:
          session.activeCrewId && ids.includes(session.activeCrewId)
            ? session.activeCrewId
            : ids[0] || null,
      })
      if (next) setUser(next)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      await ensureDemoAccounts()
      if (cancelled) return
      const session = getSessionUser()
      if (session) {
        // Normalize older sessions without crew fields
        const normalized: User = {
          ...session,
          crewIds: session.crewIds || [],
          activeCrewId: session.activeCrewId ?? null,
        }
        setSessionUser(normalized)
        setUser(normalized)
        setCrews(listCrewsForUser(normalized.id))
      }
      setReady(true)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const result = await authenticate(email, password)
    if (!result.ok) {
      toast.error(result.error)
      return false
    }
    const u: User = {
      ...result.user,
      crewIds: result.user.crewIds || [],
      activeCrewId: result.user.activeCrewId ?? null,
    }
    setUser(u)
    setCrews(listCrewsForUser(u.id))
    toast.success(`Welcome back, ${u.name.split(' ')[0]}`)
    return true
  }, [])

  const signUp = useCallback(async (input: SignUpInput) => {
    const result = await registerAccount(input)
    if (!result.ok) {
      toast.error(result.error)
      return false
    }
    setUser(result.user)
    setCrews([])
    toast.success('Account created — join or create a crew to start field work')
    return true
  }, [])

  const logout = useCallback(() => {
    setSessionUser(null)
    setUser(null)
    setCrews([])
    toast.message('Signed out')
  }, [])

  const updateUser = useCallback((patch: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return prev
      const next = updateStoredUser(prev.id, patch)
      return next || { ...prev, ...patch }
    })
  }, [])

  const upgradePlan = useCallback((plan: PlanTier) => {
    setUser((prev) => {
      if (!prev) return prev
      const next = updateStoredUser(prev.id, { plan })
      toast.success(`Plan upgraded to ${plan.charAt(0).toUpperCase() + plan.slice(1)}`)
      return next || { ...prev, plan }
    })
  }, [])

  const requestReset = useCallback(async (email: string) => {
    const result = await requestPasswordReset(email)
    return {
      ok: true as const,
      code: result.code,
      message: result.code
        ? `Reset code ready (valid ${result.expiresInMinutes} min). Production emails this code.`
        : 'If that email is registered, a reset code has been sent. Check your inbox (and spam).',
    }
  }, [])

  const resetPassword = useCallback(async (email: string, code: string, newPassword: string) => {
    const result = await resetPasswordWithCode(email, code, newPassword)
    if (!result.ok) {
      toast.error(result.error)
      return false
    }
    toast.success('Password updated — you can sign in now')
    return true
  }, [])

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!user) return false
      const result = await storeChangePassword(user.email, currentPassword, newPassword)
      if (!result.ok) {
        toast.error(result.error)
        return false
      }
      toast.success('Password changed')
      return true
    },
    [user]
  )

  const createCrew = useCallback(
    (input: { name: string; project?: string }) => {
      if (!user) return null
      if (!input.name.trim()) {
        toast.error('Crew name is required')
        return null
      }
      const crew = storeCreateCrew({
        name: input.name,
        company: user.company,
        project: input.project,
        creator: user,
      })
      const refreshed = getSessionUser()
      if (refreshed) setUser(refreshed)
      setCrews(listCrewsForUser(user.id))
      toast.success(`Crew “${crew.name}” created — share code ${crew.joinCode}`)
      return crew
    },
    [user]
  )

  const joinCrew = useCallback(
    (joinCode: string) => {
      if (!user) return false
      const result = storeJoinCrew(joinCode, user)
      if (!result.ok) {
        toast.error(result.error)
        return false
      }
      const refreshed = getSessionUser()
      if (refreshed) setUser(refreshed)
      setCrews(listCrewsForUser(user.id))
      toast.success(`Joined crew “${result.crew.name}”`)
      return true
    },
    [user]
  )

  const leaveCrew = useCallback(
    (crewId: string) => {
      if (!user) return false
      const result = storeLeaveCrew(crewId, user.id)
      if (!result.ok) {
        toast.error(result.error)
        return false
      }
      const refreshed = getSessionUser()
      if (refreshed) setUser(refreshed)
      setCrews(listCrewsForUser(user.id))
      toast.message('Left crew')
      return true
    },
    [user]
  )

  const setActiveCrew = useCallback(
    (crewId: string | null) => {
      if (!user) return
      const next = updateStoredUser(user.id, { activeCrewId: crewId })
      if (next) setUser(next)
      if (crewId) {
        const c = getCrew(crewId)
        if (c) toast.message(`Active crew: ${c.name}`)
      }
    },
    [user]
  )

  const updateMemberRole = useCallback(
    (crewId: string, memberId: string, role: CrewRole) => {
      if (!user) return false
      const result = setMemberRole(crewId, memberId, role, user.id)
      if (!result.ok) {
        toast.error(result.error)
        return false
      }
      setCrews(listCrewsForUser(user.id))
      toast.success('Member role updated')
      return true
    },
    [user]
  )

  const refreshJoinCode = useCallback(
    (crewId: string) => {
      if (!user) return false
      const result = regenerateJoinCode(crewId, user.id)
      if (!result.ok) {
        toast.error(result.error)
        return false
      }
      setCrews(listCrewsForUser(user.id))
      toast.success(`New join code: ${result.crew.joinCode}`)
      return true
    },
    [user]
  )

  const activeCrew = useMemo(() => {
    if (!user?.activeCrewId) return crews[0] || null
    return crews.find((c) => c.id === user.activeCrewId) || crews[0] || null
  }, [user, crews])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      ready,
      crews,
      activeCrew,
      login,
      signUp,
      logout,
      updateUser,
      upgradePlan,
      requestReset,
      resetPassword,
      changePassword,
      createCrew,
      joinCrew,
      leaveCrew,
      setActiveCrew,
      refreshCrews,
      updateMemberRole,
      refreshJoinCode,
    }),
    [
      user,
      ready,
      crews,
      activeCrew,
      login,
      signUp,
      logout,
      updateUser,
      upgradePlan,
      requestReset,
      resetPassword,
      changePassword,
      createCrew,
      joinCrew,
      leaveCrew,
      setActiveCrew,
      refreshCrews,
      updateMemberRole,
      refreshJoinCode,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
