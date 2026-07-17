import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { PlanTier, User, UserRole } from '@/types'
import { ADMIN_ACCOUNTS, STORAGE_KEYS } from '@/data/constants'
import { uid } from '@/lib/utils'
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
  login: (email: string, password: string) => boolean
  signUp: (input: SignUpInput) => boolean
  logout: () => void
  updateUser: (patch: Partial<User>) => void
  upgradePlan: (plan: PlanTier) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function loadUser(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.user)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

function saveUser(user: User | null) {
  if (user) localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user))
  else localStorage.removeItem(STORAGE_KEYS.user)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => loadUser())

  useEffect(() => {
    saveUser(user)
  }, [user])

  const login = useCallback((email: string, password: string) => {
    const match = ADMIN_ACCOUNTS.find(
      (a) => a.email.toLowerCase() === email.toLowerCase() && a.password === password
    )
    if (match) {
      const u: User = {
        id: uid('user'),
        name: match.name,
        email: match.email,
        company: match.company,
        role: match.role,
        plan: match.plan,
        createdAt: new Date().toISOString(),
        notifications: {
          emailAlerts: true,
          weeklyDigest: true,
          incidentEscalation: true,
        },
      }
      setUser(u)
      toast.success(`Welcome back, ${match.name.split(' ')[0]}`)
      return true
    }

    // Allow previously signed-up mock users stored under a simple registry
    try {
      const registry = JSON.parse(localStorage.getItem('drs_accounts') || '[]') as Array<{
        email: string
        password: string
        user: User
      }>
      const found = registry.find(
        (r) => r.email.toLowerCase() === email.toLowerCase() && r.password === password
      )
      if (found) {
        setUser(found.user)
        toast.success(`Welcome back, ${found.user.name.split(' ')[0]}`)
        return true
      }
    } catch {
      /* ignore */
    }

    toast.error('Invalid email or password')
    return false
  }, [])

  const signUp = useCallback((input: SignUpInput) => {
    if (!input.email || !input.password || input.password.length < 8) {
      toast.error('Please complete all fields (password min 8 characters)')
      return false
    }
    const u: User = {
      id: uid('user'),
      name: input.name,
      email: input.email,
      company: input.company,
      role: input.role,
      plan: 'starter',
      createdAt: new Date().toISOString(),
      notifications: {
        emailAlerts: true,
        weeklyDigest: true,
        incidentEscalation: true,
      },
    }
    // PRODUCTION: Replace with Supabase/Firebase Auth + user profile table
    try {
      const registry = JSON.parse(localStorage.getItem('drs_accounts') || '[]') as Array<{
        email: string
        password: string
        user: User
      }>
      if (registry.some((r) => r.email.toLowerCase() === input.email.toLowerCase())) {
        toast.error('An account with this email already exists')
        return false
      }
      registry.push({ email: input.email, password: input.password, user: u })
      localStorage.setItem('drs_accounts', JSON.stringify(registry))
    } catch {
      /* ignore */
    }
    setUser(u)
    toast.success('Account created — welcome to Dynamic Risk Safety')
    return true
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    toast.message('Signed out')
  }, [])

  const updateUser = useCallback((patch: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return prev
      const next = { ...prev, ...patch }
      // Keep registry in sync for mock accounts
      try {
        const registry = JSON.parse(localStorage.getItem('drs_accounts') || '[]') as Array<{
          email: string
          password: string
          user: User
        }>
        const idx = registry.findIndex((r) => r.email === prev.email)
        if (idx >= 0) {
          registry[idx].user = next
          localStorage.setItem('drs_accounts', JSON.stringify(registry))
        }
      } catch {
        /* ignore */
      }
      return next
    })
  }, [])

  const upgradePlan = useCallback((plan: PlanTier) => {
    setUser((prev) => {
      if (!prev) return prev
      toast.success(`Plan upgraded to ${plan.charAt(0).toUpperCase() + plan.slice(1)}`)
      return { ...prev, plan }
    })
  }, [])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      login,
      signUp,
      logout,
      updateUser,
      upgradePlan,
    }),
    [user, login, signUp, logout, updateUser, upgradePlan]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
