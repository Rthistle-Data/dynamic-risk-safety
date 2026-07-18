import type { PlanTier, User, UserRole } from '@/types'
import { hashPassword, verifyPassword, generateResetCode } from '@/lib/password'
import { uid } from '@/lib/utils'
import { ADMIN_ACCOUNTS } from '@/data/constants'
import { applyPlatformAdminOverrides } from '@/lib/plans'

const ACCOUNTS_KEY = 'drs_accounts_v2'
const SESSION_KEY = 'drs_user'
const RESET_KEY = 'drs_password_resets'

export interface StoredAccount {
  email: string
  /** PBKDF2 salt$hash — never plain text */
  passwordHash: string
  user: User
}

interface ResetEntry {
  email: string
  code: string
  expiresAt: number
  /** One-time use */
  used: boolean
}

function loadAccounts(): StoredAccount[] {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]') as StoredAccount[]
  } catch {
    return []
  }
}

function saveAccounts(accounts: StoredAccount[]) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
}

function loadResets(): ResetEntry[] {
  try {
    return JSON.parse(localStorage.getItem(RESET_KEY) || '[]') as ResetEntry[]
  } catch {
    return []
  }
}

function saveResets(entries: ResetEntry[]) {
  localStorage.setItem(RESET_KEY, JSON.stringify(entries))
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase()
}

/** Seed demo admin accounts once (hashed) so existing demos keep working */
export async function ensureDemoAccounts(): Promise<void> {
  const accounts = loadAccounts()
  let changed = false
  for (const demo of ADMIN_ACCOUNTS) {
    const email = normalizeEmail(demo.email)
    if (accounts.some((a) => a.email === email)) continue
    const passwordHash = await hashPassword(demo.password)
    const user: User = {
      id: uid('user'),
      name: demo.name,
      email: demo.email,
      company: demo.company,
      role: demo.role,
      plan: demo.plan,
      createdAt: new Date().toISOString(),
      crewIds: [],
      activeCrewId: null,
      notifications: {
        emailAlerts: true,
        weeklyDigest: true,
        incidentEscalation: true,
      },
    }
    accounts.push({ email, passwordHash, user })
    changed = true
  }
  // Migrate legacy plain-text registry if present
  try {
    const legacy = JSON.parse(localStorage.getItem('drs_accounts') || '[]') as Array<{
      email: string
      password: string
      user: User
    }>
    for (const row of legacy) {
      const email = normalizeEmail(row.email)
      if (accounts.some((a) => a.email === email)) continue
      const passwordHash = await hashPassword(row.password)
      const user: User = {
        ...row.user,
        email: row.user.email || row.email,
        crewIds: row.user.crewIds || [],
        activeCrewId: row.user.activeCrewId ?? null,
      }
      accounts.push({ email, passwordHash, user })
      changed = true
    }
    if (legacy.length) localStorage.removeItem('drs_accounts')
  } catch {
    /* ignore */
  }
  if (changed) saveAccounts(accounts)
}

export function getSessionUser(): User | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

export function setSessionUser(user: User | null) {
  if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user))
  else localStorage.removeItem(SESSION_KEY)
}

export function findAccountByEmail(email: string): StoredAccount | undefined {
  return loadAccounts().find((a) => a.email === normalizeEmail(email))
}

export async function registerAccount(input: {
  name: string
  email: string
  company: string
  role: UserRole
  password: string
}): Promise<{ ok: true; user: User } | { ok: false; error: string }> {
  const email = normalizeEmail(input.email)
  if (!email || !input.password || input.password.length < 8) {
    return { ok: false, error: 'Password must be at least 8 characters' }
  }
  if (!input.name.trim() || !input.company.trim()) {
    return { ok: false, error: 'Name and company are required' }
  }
  const accounts = loadAccounts()
  if (accounts.some((a) => a.email === email)) {
    return { ok: false, error: 'An account with this email already exists' }
  }
  const passwordHash = await hashPassword(input.password)
  const user = applyPlatformAdminOverrides({
    id: uid('user'),
    name: input.name.trim(),
    email: input.email.trim(),
    company: input.company.trim(),
    role: input.role,
    // All new self-serve accounts are Trial (starter) — no paid upgrade in-app
    plan: 'starter' as PlanTier,
    createdAt: new Date().toISOString(),
    crewIds: [] as string[],
    activeCrewId: null as string | null,
    notifications: {
      emailAlerts: true,
      weeklyDigest: true,
      incidentEscalation: true,
    },
  })
  accounts.push({ email, passwordHash, user })
  saveAccounts(accounts)
  setSessionUser(user)
  return { ok: true, user }
}

export async function authenticate(
  email: string,
  password: string
): Promise<{ ok: true; user: User } | { ok: false; error: string }> {
  await ensureDemoAccounts()
  const account = findAccountByEmail(email)
  if (!account) return { ok: false, error: 'Invalid email or password' }
  const valid = await verifyPassword(password, account.passwordHash)
  if (!valid) return { ok: false, error: 'Invalid email or password' }
  const user = applyPlatformAdminOverrides(account.user)
  // Persist elevated admin role/plan if needed
  if (user.plan !== account.user.plan || user.role !== account.user.role) {
    const accounts = loadAccounts()
    const idx = accounts.findIndex((a) => a.email === account.email)
    if (idx >= 0) {
      accounts[idx] = { ...accounts[idx]!, user }
      saveAccounts(accounts)
    }
  }
  setSessionUser(user)
  return { ok: true, user }
}

export function updateStoredUser(userId: string, patch: Partial<User>): User | null {
  const accounts = loadAccounts()
  const idx = accounts.findIndex((a) => a.user.id === userId)
  if (idx < 0) return null
  const next = { ...accounts[idx]!.user, ...patch }
  accounts[idx] = { ...accounts[idx]!, user: next }
  saveAccounts(accounts)
  const session = getSessionUser()
  if (session?.id === userId) setSessionUser(next)
  return next
}

export async function changePassword(
  email: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (newPassword.length < 8) return { ok: false, error: 'New password must be at least 8 characters' }
  const accounts = loadAccounts()
  const idx = accounts.findIndex((a) => a.email === normalizeEmail(email))
  if (idx < 0) return { ok: false, error: 'Account not found' }
  const valid = await verifyPassword(currentPassword, accounts[idx]!.passwordHash)
  if (!valid) return { ok: false, error: 'Current password is incorrect' }
  accounts[idx] = { ...accounts[idx]!, passwordHash: await hashPassword(newPassword) }
  saveAccounts(accounts)
  return { ok: true }
}

/**
 * Request password reset. Returns a code that production would email.
 * For this SPA demo the code is returned so the UI can show it once
 * (simulating inbox delivery until Supabase/email is wired).
 */
export async function requestPasswordReset(
  email: string
): Promise<{ ok: true; code?: string; expiresInMinutes: number }> {
  await ensureDemoAccounts()
  const account = findAccountByEmail(email)
  // Always succeed from UX perspective (no email enumeration)
  if (!account) {
    return { ok: true, expiresInMinutes: 15 }
  }
  const code = generateResetCode()
  const entries = loadResets().filter((e) => e.email !== normalizeEmail(email) || e.used)
  entries.push({
    email: normalizeEmail(email),
    code,
    expiresAt: Date.now() + 15 * 60 * 1000,
    used: false,
  })
  saveResets(entries)
  return { ok: true, code, expiresInMinutes: 15 }
}

export async function resetPasswordWithCode(
  email: string,
  code: string,
  newPassword: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (newPassword.length < 8) return { ok: false, error: 'Password must be at least 8 characters' }
  const emailN = normalizeEmail(email)
  const entries = loadResets()
  const entry = entries.find(
    (e) => e.email === emailN && e.code === code.trim() && !e.used && e.expiresAt > Date.now()
  )
  if (!entry) return { ok: false, error: 'Invalid or expired reset code' }
  const accounts = loadAccounts()
  const idx = accounts.findIndex((a) => a.email === emailN)
  if (idx < 0) return { ok: false, error: 'Account not found' }
  accounts[idx] = { ...accounts[idx]!, passwordHash: await hashPassword(newPassword) }
  saveAccounts(accounts)
  entry.used = true
  saveResets(entries)
  return { ok: true }
}

export function getAccountByUserId(userId: string): StoredAccount | undefined {
  return loadAccounts().find((a) => a.user.id === userId)
}

export function listUsersByIds(ids: string[]): User[] {
  const set = new Set(ids)
  return loadAccounts()
    .filter((a) => set.has(a.user.id))
    .map((a) => a.user)
}
