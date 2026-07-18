import { useState } from 'react'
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

type AuthMode = 'login' | 'signup' | 'forgot' | 'reset'

export function LoginModal({
  open,
  onClose,
  onSwitchToSignUp,
}: {
  open: boolean
  onClose: () => void
  onSwitchToSignUp: () => void
}) {
  const { login } = useAuth()
  const [mode, setMode] = useState<AuthMode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [resetCode, setResetCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [demoCode, setDemoCode] = useState<string | null>(null)

  const resetLocal = () => {
    setMode('login')
    setPassword('')
    setResetCode('')
    setNewPassword('')
    setDemoCode(null)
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

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={
        mode === 'login'
          ? 'Sign in'
          : mode === 'forgot'
            ? 'Forgot password'
            : mode === 'reset'
              ? 'Reset password'
              : 'Sign in'
      }
      description={
        mode === 'login'
          ? 'Use your work email and password.'
          : mode === 'forgot'
            ? 'We’ll send a one-time code to your email.'
            : 'Enter the code and choose a new password.'
      }
      size="sm"
    >
      {mode === 'login' && (
        <LoginForm
          email={email}
          setEmail={setEmail}
          password={password}
          setPassword={setPassword}
          show={show}
          setShow={setShow}
          loading={loading}
          onSubmit={handleLogin}
          onForgot={() => {
            setMode('forgot')
            setDemoCode(null)
          }}
          onSwitchToSignUp={() => {
            handleClose()
            onSwitchToSignUp()
          }}
        />
      )}
      {mode === 'forgot' && (
        <ForgotForm
          email={email}
          setEmail={setEmail}
          loading={loading}
          setLoading={setLoading}
          demoCode={demoCode}
          setDemoCode={setDemoCode}
          onBack={() => setMode('login')}
          onHasCode={() => setMode('reset')}
        />
      )}
      {mode === 'reset' && (
        <ResetForm
          email={email}
          setEmail={setEmail}
          code={resetCode}
          setCode={setResetCode}
          newPassword={newPassword}
          setNewPassword={setNewPassword}
          loading={loading}
          setLoading={setLoading}
          onBack={() => setMode('forgot')}
          onDone={() => {
            setMode('login')
            setPassword('')
            setNewPassword('')
            setResetCode('')
            setDemoCode(null)
          }}
        />
      )}
    </Modal>
  )
}

function LoginForm({
  email,
  setEmail,
  password,
  setPassword,
  show,
  setShow,
  loading,
  onSubmit,
  onForgot,
  onSwitchToSignUp,
}: {
  email: string
  setEmail: (v: string) => void
  password: string
  setPassword: (v: string) => void
  show: boolean
  setShow: (v: boolean | ((s: boolean) => boolean)) => void
  loading: boolean
  onSubmit: (e: React.FormEvent) => void
  onForgot: () => void
  onSwitchToSignUp: () => void
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-4 p-6">
      <div className="flex items-start gap-3 rounded-xl bg-teal-50 px-3 py-2.5 text-xs text-teal-800">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p className="font-semibold">Demo accounts (optional)</p>
          <p className="mt-0.5 opacity-90">admin@dynamicrisksafety.com / AdminPass123!</p>
          <p className="opacity-90">Or create your own email account below.</p>
        </div>
      </div>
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
        <button type="button" className="text-xs font-semibold text-teal-600 hover:underline" onClick={onForgot}>
          Forgot password?
        </button>
      </div>
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? 'Signing in…' : 'Sign in'}
      </Button>
      <p className="text-center text-sm text-slate-500">
        New here?{' '}
        <button type="button" className="font-semibold text-teal-600 hover:underline" onClick={onSwitchToSignUp}>
          Create an account
        </button>
      </p>
    </form>
  )
}

function ForgotForm({
  email,
  setEmail,
  loading,
  setLoading,
  demoCode,
  setDemoCode,
  onBack,
  onHasCode,
}: {
  email: string
  setEmail: (v: string) => void
  loading: boolean
  setLoading: (v: boolean) => void
  demoCode: string | null
  setDemoCode: (v: string | null) => void
  onBack: () => void
  onHasCode: () => void
}) {
  const { requestReset } = useAuth()

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) {
      toast.error('Enter your email')
      return
    }
    setLoading(true)
    const result = await requestReset(email)
    setLoading(false)
    if (result.code) {
      setDemoCode(result.code)
      toast.success('Reset code ready')
    } else {
      toast.message(result.message)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 p-6">
      <div className="flex items-start gap-3 rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
        <Mail className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
        <p>
          Enter the email on your account. You’ll receive a 6-digit code to set a new password.
          Codes expire in 15 minutes.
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
      {demoCode && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-3 text-sm text-teal-900">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">Your reset code</p>
          <p className="mt-1 font-mono text-2xl font-bold tracking-[0.3em]">{demoCode}</p>
          <p className="mt-2 text-xs text-teal-800">
            Production builds email this code. Showing it here so you can complete reset without a mail
            server.
          </p>
        </div>
      )}
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? 'Sending…' : 'Send reset code'}
      </Button>
      <div className="flex flex-col gap-2 text-center text-sm">
        <button type="button" className="font-semibold text-teal-600 hover:underline" onClick={onHasCode}>
          I have a code
        </button>
        <button type="button" className="text-slate-500 hover:underline" onClick={onBack}>
          Back to sign in
        </button>
      </div>
    </form>
  )
}

function ResetForm({
  email,
  setEmail,
  code,
  setCode,
  newPassword,
  setNewPassword,
  loading,
  setLoading,
  onBack,
  onDone,
}: {
  email: string
  setEmail: (v: string) => void
  code: string
  setCode: (v: string) => void
  newPassword: string
  setNewPassword: (v: string) => void
  loading: boolean
  setLoading: (v: boolean) => void
  onBack: () => void
  onDone: () => void
}) {
  const { resetPassword } = useAuth()
  const [show, setShow] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const ok = await resetPassword(email, code, newPassword)
    setLoading(false)
    if (ok) onDone()
  }

  return (
    <form onSubmit={submit} className="space-y-4 p-6">
      <div className="flex items-start gap-3 rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
        <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
        <p>Enter the 6-digit code and your new password (min. 8 characters).</p>
      </div>
      <Field label="Email">
        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </Field>
      <Field label="Reset code">
        <Input
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          required
          inputMode="numeric"
          placeholder="000000"
          className="font-mono tracking-widest"
        />
      </Field>
      <Field label="New password">
        <div className="relative">
          <Input
            type={show ? 'text' : 'password'}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={8}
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
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? 'Updating…' : 'Update password'}
      </Button>
      <p className="text-center text-sm">
        <button type="button" className="text-slate-500 hover:underline" onClick={onBack}>
          Back
        </button>
      </p>
    </form>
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
  const { signUp } = useAuth()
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.password !== form.confirm) {
      toast.error('Passwords do not match')
      return
    }
    setLoading(true)
    const ok = await signUp({
      name: form.name,
      email: form.email,
      company: form.company,
      role: form.role,
      password: form.password,
    })
    setLoading(false)
    if (ok) onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create your account"
      description="Sign up with email — then join a crew for tailgates and FLHAs."
      size="md"
    >
      <form onSubmit={handleSubmit} className="grid gap-4 p-6 sm:grid-cols-2">
        <div className="sm:col-span-2 flex items-start gap-3 rounded-xl bg-navy-900/5 px-3 py-2.5 text-xs text-slate-600">
          <Users className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
          <p>
            After signup, create a crew or enter a <strong>join code</strong> from your supervisor to
            participate in shared tailgates and submit personal FLHAs.
          </p>
        </div>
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
            {loading ? 'Creating account…' : 'Create account'}
          </Button>
          <p className="mt-3 text-center text-sm text-slate-500">
            Already have an account?{' '}
            <button type="button" className="font-semibold text-teal-600 hover:underline" onClick={onSwitchToLogin}>
              Sign in
            </button>
          </p>
        </div>
      </form>
    </Modal>
  )
}
