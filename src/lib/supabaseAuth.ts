import type { User as SupabaseUser } from '@supabase/supabase-js'
import type { PlanTier, User, UserRole } from '@/types'
import { getAuthRedirectUrl, supabase } from '@/lib/supabase'
import { applyPlatformAdminOverrides } from '@/lib/plans'

export type ProfileMeta = {
  name?: string
  company?: string
  role?: UserRole
  plan?: PlanTier
  crewIds?: string[]
  activeCrewId?: string | null
}

export function mapSupabaseUser(su: SupabaseUser): User {
  const meta = (su.user_metadata || {}) as ProfileMeta
  const base: User = {
    id: su.id,
    name: meta.name || su.email?.split('@')[0] || 'User',
    email: su.email || '',
    company: meta.company || '',
    role: meta.role || 'Field Worker',
    // New / standard accounts stay on trial (starter) unless platform admin
    plan: meta.plan || 'starter',
    createdAt: su.created_at || new Date().toISOString(),
    crewIds: Array.isArray(meta.crewIds) ? meta.crewIds : [],
    activeCrewId: meta.activeCrewId ?? null,
    notifications: {
      emailAlerts: true,
      weeklyDigest: true,
      incidentEscalation: true,
    },
  }
  return applyPlatformAdminOverrides(base)
}

export async function sbSignUp(input: {
  name: string
  email: string
  company: string
  role: UserRole
  password: string
}): Promise<{ ok: true; user: User | null; needsEmailConfirm: boolean } | { ok: false; error: string }> {
  if (!supabase) return { ok: false, error: 'Email auth is not configured' }

  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo: getAuthRedirectUrl('/'),
      data: {
        name: input.name.trim(),
        company: input.company.trim(),
        role: input.role,
        plan: 'starter',
        crewIds: [],
        activeCrewId: null,
      } satisfies ProfileMeta,
    },
  })

  if (error) return { ok: false, error: error.message }

  // When email confirmation is required, session is null
  const needsEmailConfirm = !data.session
  const user = data.user ? mapSupabaseUser(data.user) : null
  return { ok: true, user: data.session && user ? user : null, needsEmailConfirm }
}

export async function sbSignIn(
  email: string,
  password: string
): Promise<{ ok: true; user: User } | { ok: false; error: string }> {
  if (!supabase) return { ok: false, error: 'Email auth is not configured' }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  })
  if (error) return { ok: false, error: error.message }
  if (!data.user) return { ok: false, error: 'Sign in failed' }
  return { ok: true, user: mapSupabaseUser(data.user) }
}

export async function sbSignOut() {
  if (!supabase) return
  await supabase.auth.signOut()
}

export async function sbGetSessionUser(): Promise<User | null> {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  if (!data.session?.user) return null
  return mapSupabaseUser(data.session.user)
}

export async function sbRequestPasswordReset(
  email: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!supabase) return { ok: false, error: 'Email auth is not configured' }

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: getAuthRedirectUrl('/?recovery=1'),
  })
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}

export async function sbUpdatePassword(
  newPassword: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!supabase) return { ok: false, error: 'Email auth is not configured' }
  if (newPassword.length < 8) return { ok: false, error: 'Password must be at least 8 characters' }

  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}

export async function sbChangePassword(
  email: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!supabase) return { ok: false, error: 'Email auth is not configured' }
  if (newPassword.length < 8) return { ok: false, error: 'Password must be at least 8 characters' }

  // Re-auth with current password, then update
  const { error: signErr } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password: currentPassword,
  })
  if (signErr) return { ok: false, error: 'Current password is incorrect' }

  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}

export async function sbUpdateProfile(
  patch: Partial<User>
): Promise<{ ok: true; user: User } | { ok: false; error: string }> {
  if (!supabase) return { ok: false, error: 'Email auth is not configured' }

  const { data: sessionData } = await supabase.auth.getUser()
  if (!sessionData.user) return { ok: false, error: 'Not signed in' }

  const prev = mapSupabaseUser(sessionData.user)
  const nextMeta: ProfileMeta = {
    name: patch.name ?? prev.name,
    company: patch.company ?? prev.company,
    role: patch.role ?? prev.role,
    plan: patch.plan ?? prev.plan,
    crewIds: patch.crewIds ?? prev.crewIds,
    activeCrewId: patch.activeCrewId !== undefined ? patch.activeCrewId : prev.activeCrewId,
  }

  const { data, error } = await supabase.auth.updateUser({ data: nextMeta })
  if (error) return { ok: false, error: error.message }
  if (!data.user) return { ok: false, error: 'Update failed' }
  return { ok: true, user: mapSupabaseUser(data.user) }
}

export async function sbResendSignupEmail(
  email: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!supabase) return { ok: false, error: 'Email auth is not configured' }
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: { emailRedirectTo: getAuthRedirectUrl('/') },
  })
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}
