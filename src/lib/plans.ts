import type { PlanTier, User } from '@/types'

/** Platform owner — always Admin + Enterprise with full AI */
export const PLATFORM_ADMIN_EMAILS = ['reganjamesthistle@gmail.com'] as const

export function isPlatformAdmin(email?: string | null): boolean {
  if (!email) return false
  return PLATFORM_ADMIN_EMAILS.some((e) => e.toLowerCase() === email.trim().toLowerCase())
}

/** Plans that may call real SpaceXAI extraction */
export function canUseRealAI(user: User | null | undefined): boolean {
  if (!user) return false
  if (isPlatformAdmin(user.email)) return true
  return user.plan === 'professional' || user.plan === 'enterprise'
}

export function applyPlatformAdminOverrides<T extends { email: string; role?: string; plan?: PlanTier }>(
  user: T
): T {
  if (!isPlatformAdmin(user.email)) return user
  return {
    ...user,
    role: 'Admin' as T['role'],
    plan: 'enterprise' as T['plan'],
  }
}

export function planLabel(plan?: PlanTier | null): string {
  if (!plan) return 'Trial'
  if (plan === 'starter') return 'Trial'
  return plan.charAt(0).toUpperCase() + plan.slice(1)
}
