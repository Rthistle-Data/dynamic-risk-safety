import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Input'
import { useAuth } from '@/context/AuthContext'
import type { UserRole } from '@/types'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'

const ROLES: UserRole[] = [
  'Admin',
  'Safety Lead',
  'Supervisor',
  'HSE Coordinator',
  'Field Worker',
  'Manager',
]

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
  const [email, setEmail] = useState('admin@dynamicrisksafety.com')
  const [password, setPassword] = useState('AdminPass123!')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    await new Promise((r) => setTimeout(r, 400))
    const ok = login(email, password)
    setLoading(false)
    if (ok) onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="Sign in" description="Access your safety intelligence workspace." size="sm">
      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        <div className="flex items-start gap-3 rounded-xl bg-teal-50 px-3 py-2.5 text-xs text-teal-800">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Demo accounts</p>
            <p className="mt-0.5 opacity-90">admin@dynamicrisksafety.com / AdminPass123!</p>
            <p className="opacity-90">safety.lead@dynamicrisksafety.com / Safety2026!</p>
          </div>
        </div>
        <Field label="Email">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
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
  const { signUp } = useAuth()
  const [form, setForm] = useState({
    name: '',
    email: '',
    company: '',
    role: 'HSE Coordinator' as UserRole,
    password: '',
  })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    await new Promise((r) => setTimeout(r, 500))
    const ok = signUp(form)
    setLoading(false)
    if (ok) onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="Create your account" description="Start free — no credit card required." size="md">
      <form onSubmit={handleSubmit} className="grid gap-4 p-6 sm:grid-cols-2">
        <Field label="Full name" className="sm:col-span-1">
          <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Work email" className="sm:col-span-1">
          <Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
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
        <Field label="Password" className="sm:col-span-2">
          <Input
            type="password"
            required
            minLength={8}
            placeholder="Min. 8 characters"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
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
