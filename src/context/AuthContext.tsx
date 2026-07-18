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
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import {
  mapSupabaseUser,
  sbChangePassword,
  sbGetSessionUser,
  sbRequestPasswordReset,
  sbSignIn,
  sbSignOut,
  sbSignUp,
  sbUpdatePassword,
  sbUpdateProfile,
  sbResendSignupEmail,
} from '@/lib/supabaseAuth'
import type { CrewRole } from '@/types'
import { applyPlatformAdminOverrides } from '@/lib/plans'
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
  /** Real email (Supabase) is active */
  emailAuthEnabled: boolean
  /** User arrived from password-recovery email link */
  passwordRecovery: boolean
  clearPasswordRecovery: () => void
  crews: Crew[]
  activeCrew: Crew | null
  login: (email: string, password: string) => Promise<boolean>
  signUp: (input: SignUpInput) => Promise<boolean | 'confirm-email'>
  logout: () => void
  updateUser: (patch: Partial<User>) => void
  upgradePlan: (plan: PlanTier) => void
  requestReset: (email: string) => Promise<{ ok: boolean; code?: string; message: string }>
  /** Local code-based reset (fallback only) */
  resetPassword: (email: string, code: string, newPassword: string) => Promise<boolean>
  /** After recovery email link — set new password while session is recovery */
  completePasswordRecovery: (newPassword: string) => Promise<boolean>
  changePassword: (currentPassword: string, newPassword: string) => Promise<boolean>
  resendConfirmation: (email: string) => Promise<boolean>
  createCrew: (input: { name: string; project?: string }) => Crew | null
  joinCrew: (joinCode: string) => boolean
  leaveCrew: (crewId: string) => boolean
  setActiveCrew: (crewId: string | null) => void
  refreshCrews: () => void
  updateMemberRole: (crewId: string, userId: string, role: CrewRole) => boolean
  refreshJoinCode: (crewId: string) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

function applyUser(u: User | null, setUser: (u: User | null) => void, setCrews: (c: Crew[]) => void) {
  if (!u) {
    setUser(null)
    setCrews([])
    return
  }
  const elevated = applyPlatformAdminOverrides({
    ...u,
    crewIds: u.crewIds || [],
    activeCrewId: u.activeCrewId ?? null,
  })
  const normalized: User = {
    ...elevated,
    role: elevated.role as User['role'],
    plan: elevated.plan as User['plan'],
  }
  setUser(normalized)
  setCrews(listCrewsForUser(normalized.id))
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [crews, setCrews] = useState<Crew[]>([])
  const [ready, setReady] = useState(false)
  const [passwordRecovery, setPasswordRecovery] = useState(false)

  const refreshCrews = useCallback(() => {
    setUser((prev) => {
      if (!prev) {
        setCrews([])
        return prev
      }
      const list = listCrewsForUser(prev.id)
      setCrews(list)
      const ids = list.map((c) => c.id)
      if (JSON.stringify(ids.sort()) !== JSON.stringify([...(prev.crewIds || [])].sort())) {
        const next = {
          ...prev,
          crewIds: ids,
          activeCrewId:
            prev.activeCrewId && ids.includes(prev.activeCrewId) ? prev.activeCrewId : ids[0] || null,
        }
        if (isSupabaseConfigured) {
          void sbUpdateProfile({ crewIds: next.crewIds, activeCrewId: next.activeCrewId })
        } else {
          updateStoredUser(prev.id, { crewIds: next.crewIds, activeCrewId: next.activeCrewId })
        }
        return next
      }
      return prev
    })
  }, [])

  useEffect(() => {
    let cancelled = false
    let unsub: (() => void) | undefined

    ;(async () => {
      if (isSupabaseConfigured && supabase) {
        // Handle recovery / invite links from email
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange(async (event, session) => {
          if (cancelled) return
          if (event === 'PASSWORD_RECOVERY') {
            setPasswordRecovery(true)
            if (session?.user) applyUser(mapSupabaseUser(session.user), setUser, setCrews)
            toast.message('Choose a new password to finish recovery')
            return
          }
          if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
            if (session?.user) applyUser(mapSupabaseUser(session.user), setUser, setCrews)
          }
          if (event === 'SIGNED_OUT') {
            applyUser(null, setUser, setCrews)
            setPasswordRecovery(false)
          }
        })
        unsub = () => subscription.unsubscribe()

        const sessionUser = await sbGetSessionUser()
        if (!cancelled) {
          if (sessionUser) applyUser(sessionUser, setUser, setCrews)
          // Detect recovery query param
          if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('recovery')) {
            // Session may already be set via detectSessionInUrl
            const { data } = await supabase.auth.getSession()
            if (data.session) setPasswordRecovery(true)
          }
          setReady(true)
        }
        return
      }

      // Local fallback (no real email)
      await ensureDemoAccounts()
      if (cancelled) return
      const session = getSessionUser()
      if (session) {
        applyUser(
          {
            ...session,
            crewIds: session.crewIds || [],
            activeCrewId: session.activeCrewId ?? null,
          },
          setUser,
          setCrews
        )
      }
      setReady(true)
    })()

    return () => {
      cancelled = true
      unsub?.()
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    if (isSupabaseConfigured) {
      const result = await sbSignIn(email, password)
      if (!result.ok) {
        toast.error(result.error)
        return false
      }
      applyUser(result.user, setUser, setCrews)
      toast.success(`Welcome back, ${result.user.name.split(' ')[0]}`)
      return true
    }

    const result = await authenticate(email, password)
    if (!result.ok) {
      toast.error(result.error)
      return false
    }
    applyUser(result.user, setUser, setCrews)
    toast.success(`Welcome back, ${result.user.name.split(' ')[0]}`)
    return true
  }, [])

  const signUp = useCallback(async (input: SignUpInput) => {
    if (isSupabaseConfigured) {
      const result = await sbSignUp(input)
      if (!result.ok) {
        toast.error(result.error)
        return false
      }
      if (result.needsEmailConfirm) {
        toast.success('Check your email to confirm your account')
        return 'confirm-email'
      }
      if (result.user) {
        applyUser(result.user, setUser, setCrews)
        toast.success('Account created — join or create a crew to start field work')
      }
      return true
    }

    const result = await registerAccount(input)
    if (!result.ok) {
      toast.error(result.error)
      return false
    }
    applyUser(result.user, setUser, setCrews)
    toast.success('Account created (local mode — configure Supabase for real email)')
    return true
  }, [])

  const logout = useCallback(() => {
    if (isSupabaseConfigured) {
      void sbSignOut()
    } else {
      setSessionUser(null)
    }
    applyUser(null, setUser, setCrews)
    setPasswordRecovery(false)
    toast.message('Signed out')
  }, [])

  const updateUser = useCallback((patch: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return prev
      if (isSupabaseConfigured) {
        void sbUpdateProfile(patch).then((r) => {
          if (r.ok) setUser(r.user)
        })
        return { ...prev, ...patch }
      }
      const next = updateStoredUser(prev.id, patch)
      return next || { ...prev, ...patch }
    })
  }, [])

  const upgradePlan = useCallback((plan: PlanTier) => {
    updateUser({ plan })
    toast.success(`Plan upgraded to ${plan.charAt(0).toUpperCase() + plan.slice(1)}`)
  }, [updateUser])

  const requestReset = useCallback(async (email: string) => {
    if (isSupabaseConfigured) {
      const result = await sbRequestPasswordReset(email)
      if (!result.ok) {
        toast.error(result.error)
        return { ok: false, message: result.error }
      }
      return {
        ok: true,
        message:
          'If an account exists for that email, a reset link is on the way. Check inbox and spam.',
      }
    }

    const result = await requestPasswordReset(email)
    return {
      ok: true as const,
      code: result.code,
      message: result.code
        ? `Local mode reset code (valid ${result.expiresInMinutes} min). Configure Supabase for real email.`
        : 'If that email is registered, a reset code has been sent.',
    }
  }, [])

  const resetPassword = useCallback(async (email: string, code: string, newPassword: string) => {
    if (isSupabaseConfigured) {
      toast.error('Use the link in your email to reset your password')
      return false
    }
    const result = await resetPasswordWithCode(email, code, newPassword)
    if (!result.ok) {
      toast.error(result.error)
      return false
    }
    toast.success('Password updated — you can sign in now')
    return true
  }, [])

  const completePasswordRecovery = useCallback(async (newPassword: string) => {
    if (!isSupabaseConfigured) return false
    const result = await sbUpdatePassword(newPassword)
    if (!result.ok) {
      toast.error(result.error)
      return false
    }
    setPasswordRecovery(false)
    // Clean recovery query from URL
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href)
      url.searchParams.delete('recovery')
      window.history.replaceState({}, '', url.pathname + url.search + url.hash)
    }
    toast.success('Password updated')
    const u = await sbGetSessionUser()
    if (u) applyUser(u, setUser, setCrews)
    return true
  }, [])

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!user) return false
      if (isSupabaseConfigured) {
        const result = await sbChangePassword(user.email, currentPassword, newPassword)
        if (!result.ok) {
          toast.error(result.error)
          return false
        }
        toast.success('Password changed')
        return true
      }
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

  const resendConfirmation = useCallback(async (email: string) => {
    if (!isSupabaseConfigured) {
      toast.message('Email confirmation only works with Supabase configured')
      return false
    }
    const result = await sbResendSignupEmail(email)
    if (!result.ok) {
      toast.error(result.error)
      return false
    }
    toast.success('Confirmation email resent')
    return true
  }, [])

  const persistCrewIds = useCallback((u: User, crewIds: string[], activeCrewId: string | null) => {
    if (isSupabaseConfigured) {
      void sbUpdateProfile({ crewIds, activeCrewId })
      setUser({ ...u, crewIds, activeCrewId })
    } else {
      const next = updateStoredUser(u.id, { crewIds, activeCrewId })
      if (next) setUser(next)
    }
  }, [])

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
      const crewIds = [...new Set([...(user.crewIds || []), crew.id])]
      persistCrewIds(user, crewIds, crew.id)
      setCrews(listCrewsForUser(user.id))
      toast.success(`Crew “${crew.name}” created — share code ${crew.joinCode}`)
      return crew
    },
    [user, persistCrewIds]
  )

  const joinCrew = useCallback(
    (joinCode: string) => {
      if (!user) return false
      const result = storeJoinCrew(joinCode, user)
      if (!result.ok) {
        toast.error(result.error)
        return false
      }
      const crewIds = [...new Set([...(user.crewIds || []), result.crew.id])]
      persistCrewIds(user, crewIds, result.crew.id)
      setCrews(listCrewsForUser(user.id))
      toast.success(`Joined crew “${result.crew.name}”`)
      return true
    },
    [user, persistCrewIds]
  )

  const leaveCrew = useCallback(
    (crewId: string) => {
      if (!user) return false
      const result = storeLeaveCrew(crewId, user.id)
      if (!result.ok) {
        toast.error(result.error)
        return false
      }
      const crewIds = (user.crewIds || []).filter((id) => id !== crewId)
      const activeCrewId = user.activeCrewId === crewId ? crewIds[0] || null : user.activeCrewId
      persistCrewIds(user, crewIds, activeCrewId)
      setCrews(listCrewsForUser(user.id))
      toast.message('Left crew')
      return true
    },
    [user, persistCrewIds]
  )

  const setActiveCrew = useCallback(
    (crewId: string | null) => {
      if (!user) return
      persistCrewIds(user, user.crewIds || [], crewId)
      if (crewId) {
        const c = getCrew(crewId)
        if (c) toast.message(`Active crew: ${c.name}`)
      }
    },
    [user, persistCrewIds]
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

  const clearPasswordRecovery = useCallback(() => setPasswordRecovery(false), [])

  const activeCrew = useMemo(() => {
    if (!user?.activeCrewId) return crews[0] || null
    return crews.find((c) => c.id === user.activeCrewId) || crews[0] || null
  }, [user, crews])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      ready,
      emailAuthEnabled: isSupabaseConfigured,
      passwordRecovery,
      clearPasswordRecovery,
      crews,
      activeCrew,
      login,
      signUp,
      logout,
      updateUser,
      upgradePlan,
      requestReset,
      resetPassword,
      completePasswordRecovery,
      changePassword,
      resendConfirmation,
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
      passwordRecovery,
      clearPasswordRecovery,
      crews,
      activeCrew,
      login,
      signUp,
      logout,
      updateUser,
      upgradePlan,
      requestReset,
      resetPassword,
      completePasswordRecovery,
      changePassword,
      resendConfirmation,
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
