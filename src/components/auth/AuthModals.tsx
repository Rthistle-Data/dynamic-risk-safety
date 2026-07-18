import { useEffect, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Input'
import { useAuth } from '@/context/AuthContext'
import type { UserRole } from '@/types'
import { Eye, EyeOff, KeyRound, Mail, ShieldCheck, Users } from 'lucide-react'
import { toast } from 'sonner'

const ROLES: UserRole[] = [
  'Admin',
  'Safety Lead',
  'Supervisor',
  'HSE Coordinator',
  'Field Worker',
  'Manager',
]

type AuthMode = 'login' | 'forgot' | 'reset-local' | 'confirm-sent'

export function LoginModal({
  open,
  onClose,
  onSwitchToSignUp,
}: {
  open: boolean
  onClose: () => void
  onSwitchToSignUp: () => void
}) {
  const { login, requestReset, resetPassword, emailAuthEnabled, resendConfirmation } = useAuth()
  const [mode, setMode] = useState<AuthMode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [resetCode, setResetCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [localCode, setLocalCode] = useState<string | null>(null)
  const [resetSent, setResetSent] = useState(false)

  const resetLocal = () => {
    setMode('login')
    setPassword('')
    setResetCode('')
    setNewPassword('')
    setLocalCode(null)
    setResetSent(false)
    setLoading(false)
  }

  const handleClose = () => {
    resetLocal()
    onClose()
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const ok = await login(email, password)
    setLoading(false)
    if (ok) handleClose()
  }

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) {
      toast.error('Enter your email')
      return
    }
    setLoading(true)
    const result = await requestReset(email)
    setLoading(false)
    if (!result.ok) return
    setResetSent(true)
    if (result.code) {
      setLocalCode(result.code)
      setMode('reset-local')
    }
    toast.success(emailAuthEnabled ? 'Reset email sent' : 'Reset code ready')
  }

  const handleLocalReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const ok = await resetPassword(email, resetCode, newPassword)
    setLoading(false)
    if (ok) {
      setMode('login')
      setPassword('')
      setNewPassword('')
      setResetCode('')
      setLocalCode(null)
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={
        mode === 'login'
          ? 'Sign in'
          : mode === 'forgot'
            ? 'Forgot password'
            : mode === 'confirm-sent'
              ? 'Check your email'
              : 'Reset password'
      }
      description={
        mode === 'login'
          ? emailAuthEnabled
            ? 'Sign in with the email you registered.'
            : 'Local accounts — configure Supabase for real email.'
          : mode === 'forgot'
            ? emailAuthEnabled
              ? 'We’ll email you a secure reset link.'
              : 'Local mode: you’ll get a one-time code.'
            : mode === 'confirm-sent'
              ? 'Confirm your address to activate the account.'
              : 'Enter the code and a new password.'
      }
      size="sm"
    >
      {mode === 'login' && (
        <form onSubmit={handleLogin} className="space-y-4 p-6">
          {emailAuthEnabled ? (
            <div className="flex items-start gap-3 rounded-xl bg-teal-50 px-3 py-2.5 text-xs text-teal-800">
              <Mail className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                <span className="font-semibold">Real email auth is on.</span> Password resets and
                signup confirmations go to your inbox.
              </p>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-xl bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">Email not configured</p>
                <p className="mt-0.5 opacity-90">
                  Add <code className="rounded bg-white/80 px-1">VITE_SUPABASE_URL</code> and{' '}
                  <code className="rounded bg-white/80 px-1">VITE_SUPABASE_ANON_KEY</code> (see{' '}
                  <code className="rounded bg-white/80 px-1">supabase/README.md</code>). Demo:{' '}
                  admin@dynamicrisksafety.com / AdminPass123!
                </p>
              </div>
            </div>
          )}
          <Field label="Email">
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="you@company.com"
            />
          </Field>
          <Field label="Password">
            <div className="relative">
              <Input
                type={show ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="pr-10"
              />
              <button
                type="button"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? 'Hide password' : 'Show password'}
              >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>
          <div className="flex justify-end">
            <button
              type="button"
              className="text-xs font-semibold text-teal-600 hover:underline"
              onClick={() => {
                setMode('forgot')
                setResetSent(false)
                setLocalCode(null)
              }}
            >
              Forgot password?
            </button>
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </Button>
          <p className="text-center text-sm text-slate-500">
            New here?{' '}
            <button
              type="button"
              className="font-semibold text-teal-600 hover:underline"
              onClick={() => {
                handleClose()
                onSwitchToSignUp()
              }}
            >
              Create an account
            </button>
          </p>
        </form>
      )}

      {mode === 'forgot' && (
        <form onSubmit={handleForgot} className="space-y-4 p-6">
          <div className="flex items-start gap-3 rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
            <p>
              {emailAuthEnabled
                ? 'Enter your account email. We’ll send a link that expires after a short time.'
                : 'Local mode generates a 6-digit code. Configure Supabase to receive a real email.'}
            </p>
          </div>
          <Field label="Email">
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </Field>
          {resetSent && emailAuthEnabled && (
            <div className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-3 text-sm text-teal-900">
              <p className="font-semibold">Check your inbox</p>
              <p className="mt-1 text-xs">
                Open the reset link from Supabase (and spam folder). You’ll return here to set a new
                password.
              </p>
            </div>
          )}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Sending…' : emailAuthEnabled ? 'Email reset link' : 'Get reset code'}
          </Button>
          <p className="text-center text-sm">
            <button type="button" className="text-slate-500 hover:underline" onClick={() => setMode('login')}>
              Back to sign in
            </button>
          </p>
        </form>
      )}

      {mode === 'reset-local' && (
        <form onSubmit={handleLocalReset} className="space-y-4 p-6">
          <div className="flex items-start gap-3 rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
            <p>Local reset only. Prefer Supabase email links for production.</p>
          </div>
          {localCode && (
            <div className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-3 text-sm text-teal-900">
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">Reset code</p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-[0.3em]">{localCode}</p>
            </div>
          )}
          <Field label="Email">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <Field label="Reset code">
            <Input
              value={resetCode}
              onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              required
              inputMode="numeric"
              className="font-mono tracking-widest"
            />
          </Field>
          <Field label="New password">
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
            />
          </Field>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Updating…' : 'Update password'}
          </Button>
          <p className="text-center text-sm">
            <button type="button" className="text-slate-500 hover:underline" onClick={() => setMode('login')}>
              Back to sign in
            </button>
          </p>
        </form>
      )}

      {mode === 'confirm-sent' && (
        <div className="space-y-4 p-6 text-center">
          <Mail className="mx-auto h-10 w-10 text-teal-600" />
          <p className="text-sm text-slate-600">
            We sent a confirmation link to <strong>{email}</strong>. Confirm, then sign in.
          </p>
          <Button
            variant="outline"
            className="w-full"
            disabled={loading}
            onClick={async () => {
              setLoading(true)
              await resendConfirmation(email)
              setLoading(false)
            }}
          >
            Resend confirmation email
          </Button>
          <button type="button" className="text-sm text-teal-600 hover:underline" onClick={() => setMode('login')}>
            Back to sign in
          </button>
        </div>
      )}
    </Modal>
  )
}

export function SignUpModal({
  open,
  onClose,
  onSwitchToLogin,
}: {
  open: boolean
  onClose: () => void
  onSwitchToLogin: () => void
}) {
  const { signUp, emailAuthEnabled, resendConfirmation } = useAuth()
  const [form, setForm] = useState({
    name: '',
    email: '',
    company: '',
    role: 'Field Worker' as UserRole,
    password: '',
    confirm: '',
  })
  const [loading, setLoading] = useState(false)
  const [show, setShow] = useState(false)
  const [awaitingConfirm, setAwaitingConfirm] = useState(false)

  useEffect(() => {
    if (!open) {
      setAwaitingConfirm(false)
      setLoading(false)
    }
  }, [open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.password !== form.confirm) {
      toast.error('Passwords do not match')
      return
    }
    setLoading(true)
    const result = await signUp({
      name: form.name,
      email: form.email,
      company: form.company,
      role: form.role,
      password: form.password,
    })
    setLoading(false)
    if (result === 'confirm-email') {
      setAwaitingConfirm(true)
      return
    }
    if (result) onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={awaitingConfirm ? 'Confirm your email' : 'Create your account'}
      description={
        awaitingConfirm
          ? 'Click the link we emailed you to activate the account.'
          : emailAuthEnabled
            ? 'We’ll email a confirmation link to verify your address.'
            : 'Sign up locally — add Supabase for real confirmation emails.'
      }
      size="md"
    >
      {awaitingConfirm ? (
        <div className="space-y-4 p-6 text-center">
          <Mail className="mx-auto h-12 w-12 text-teal-600" />
          <p className="text-sm text-slate-600">
            Confirmation sent to <strong className="text-navy-900">{form.email}</strong>
          </p>
          <p className="text-xs text-slate-500">
            After confirming, return here and sign in. Check spam if you don’t see it within a few
            minutes.
          </p>
          <Button
            variant="outline"
            className="w-full"
            disabled={loading}
            onClick={async () => {
              setLoading(true)
              await resendConfirmation(form.email)
              setLoading(false)
            }}
          >
            Resend confirmation email
          </Button>
          <button
            type="button"
            className="text-sm font-semibold text-teal-600 hover:underline"
            onClick={() => {
              onClose()
              onSwitchToLogin()
            }}
          >
            Go to sign in
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid gap-4 p-6 sm:grid-cols-2">
          <div className="sm:col-span-2 flex items-start gap-3 rounded-xl bg-navy-900/5 px-3 py-2.5 text-xs text-slate-600">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
            <p>
              After signup{emailAuthEnabled ? ' and email confirmation' : ''}, create a crew or enter a{' '}
              <strong>join code</strong> to participate in shared tailgates and personal FLHAs.
            </p>
          </div>
          {!emailAuthEnabled && (
            <div className="sm:col-span-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Supabase is not configured — accounts stay on this device only. See{' '}
              <code className="rounded bg-white px-1">supabase/README.md</code>.
            </div>
          )}
          <Field label="Full name" className="sm:col-span-1">
            <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" />
          </Field>
          <Field label="Work email" className="sm:col-span-1">
            <Input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              autoComplete="email"
            />
          </Field>
          <Field label="Company" className="sm:col-span-1">
            <Input required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
          </Field>
          <Field label="Role" className="sm:col-span-1">
            <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Password" className="sm:col-span-1">
            <div className="relative">
              <Input
                type={show ? 'text' : 'password'}
                required
                minLength={8}
                placeholder="Min. 8 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                autoComplete="new-password"
                className="pr-10"
              />
              <button
                type="button"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600"
                onClick={() => setShow((s) => !s)}
              >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>
          <Field label="Confirm password" className="sm:col-span-1">
            <Input
              type={show ? 'text' : 'password'}
              required
              minLength={8}
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              autoComplete="new-password"
            />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Creating account…' : emailAuthEnabled ? 'Create account & email me' : 'Create account'}
            </Button>
            <p className="mt-3 text-center text-sm text-slate-500">
              Already have an account?{' '}
              <button type="button" className="font-semibold text-teal-600 hover:underline" onClick={onSwitchToLogin}>
                Sign in
              </button>
            </p>
          </div>
        </form>
      )}
    </Modal>
  )
}

/** Full-screen style recovery form when user opens reset link from email */
export function PasswordRecoveryModal() {
  const { passwordRecovery, completePasswordRecovery, clearPasswordRecovery, logout } = useAuth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)

  if (!passwordRecovery) return null

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password !== confirm) {
      toast.error('Passwords do not match')
      return
    }
    setLoading(true)
    const ok = await completePasswordRecovery(password)
    setLoading(false)
    if (ok) {
      setPassword('')
      setConfirm('')
    }
  }

  return (
    <Modal
      open={passwordRecovery}
      onClose={() => {
        clearPasswordRecovery()
      }}
      title="Set a new password"
      description="You opened a secure reset link from your email."
      size="sm"
    >
      <form onSubmit={submit} className="space-y-4 p-6">
        <div className="flex items-start gap-3 rounded-xl bg-teal-50 px-3 py-2.5 text-xs text-teal-800">
          <KeyRound className="mt-0.5 h-4 w-4 shrink-0" />
          <p>Choose a new password (min. 8 characters). You’ll stay signed in after saving.</p>
        </div>
        <Field label="New password">
          <div className="relative">
            <Input
              type={show ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
              className="pr-10"
            />
            <button
              type="button"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400"
              onClick={() => setShow((s) => !s)}
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>
        <Field label="Confirm password">
          <Input
            type={show ? 'text' : 'password'}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
          />
        </Field>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? 'Saving…' : 'Save new password'}
        </Button>
        <button
          type="button"
          className="w-full text-center text-sm text-slate-500 hover:underline"
          onClick={() => {
            clearPasswordRecovery()
            logout()
          }}
        >
          Cancel and sign out
        </button>
      </form>
    </Modal>
  )
}
