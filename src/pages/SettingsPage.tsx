import { useState } from 'react'
import { KeyRound, Mail, Trash2, Users } from 'lucide-react'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { useAuth } from '@/context/AuthContext'
import { useData } from '@/context/DataContext'
import type { AppView, UserRole } from '@/types'
import { canUseRealAI, planLabel } from '@/lib/plans'
import { toast } from 'sonner'

export function SettingsPage({ onNavigate }: { onNavigate: (v: AppView) => void }) {
  const { user, updateUser, changePassword, activeCrew, crews, emailAuthEnabled } = useAuth()
  const { clearAllData, flhas, incidents } = useData()
  const [profile, setProfile] = useState({
    name: user?.name || '',
    company: user?.company || '',
    role: (user?.role || 'HSE Coordinator') as UserRole,
  })
  const [notes, setNotes] = useState(user?.notifications || {
    emailAlerts: true,
    weeklyDigest: true,
    incidentEscalation: true,
  })
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [pwLoading, setPwLoading] = useState(false)

  const saveProfile = () => {
    updateUser({ name: profile.name, company: profile.company, role: profile.role })
    toast.success('Profile saved')
  }

  const saveNotifications = () => {
    updateUser({ notifications: notes })
    toast.success('Notification preferences saved')
  }

  const savePassword = async () => {
    if (pw.next !== pw.confirm) {
      toast.error('New passwords do not match')
      return
    }
    setPwLoading(true)
    const ok = await changePassword(pw.current, pw.next)
    setPwLoading(false)
    if (ok) setPw({ current: '', next: '', confirm: '' })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card>
        <CardHeader title="Profile" description="Your account details" />
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name">
            <Input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
          </Field>
          <Field label="Email">
            <Input value={user?.email || ''} disabled />
          </Field>
          <Field label="Company">
            <Input value={profile.company} onChange={(e) => setProfile({ ...profile, company: e.target.value })} />
          </Field>
          <Field label="Role">
            <Select value={profile.role} onChange={(e) => setProfile({ ...profile, role: e.target.value as UserRole })}>
              {['Admin', 'Safety Lead', 'Supervisor', 'HSE Coordinator', 'Field Worker', 'Manager'].map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Button onClick={saveProfile}>Save profile</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader
          title="Password"
          description={
            emailAuthEnabled
              ? 'Change password (Supabase email auth)'
              : 'Change password (local accounts — enable Supabase for real email)'
          }
        />
        <CardContent className="grid gap-4 sm:grid-cols-3">
          {emailAuthEnabled && (
            <p className="sm:col-span-3 text-xs text-teal-700">
              Forgot your password? Sign out and use <strong>Forgot password</strong> — a reset link is emailed to you.
            </p>
          )}
          <Field label="Current password">
            <Input
              type="password"
              autoComplete="current-password"
              value={pw.current}
              onChange={(e) => setPw({ ...pw, current: e.target.value })}
            />
          </Field>
          <Field label="New password">
            <Input
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={pw.next}
              onChange={(e) => setPw({ ...pw, next: e.target.value })}
            />
          </Field>
          <Field label="Confirm new password">
            <Input
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={pw.confirm}
              onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
            />
          </Field>
          <div className="sm:col-span-3">
            <Button onClick={savePassword} disabled={pwLoading || !pw.current || !pw.next}>
              <KeyRound className="h-4 w-4" />
              {pwLoading ? 'Updating…' : 'Update password'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader title="Crew membership" description="Join codes and active crew for field work" />
        <CardContent className="space-y-3 text-sm text-slate-600">
          <p>
            <span className="font-semibold text-navy-900">Crews:</span> {crews.length}
            {activeCrew ? (
              <>
                {' '}
                · Active: <strong>{activeCrew.name}</strong> ({activeCrew.joinCode})
              </>
            ) : (
              ' · No active crew'
            )}
          </p>
          <Button variant="outline" onClick={() => onNavigate('crews')}>
            <Users className="h-4 w-4" /> Manage crews
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader title="Company" description="Organization settings for multi-site programs" />
        <CardContent className="space-y-3 text-sm text-slate-600">
          <p>
            <span className="font-semibold text-navy-900">Organization:</span> {user?.company}
          </p>
          <p>
            <span className="font-semibold text-navy-900">Sites in data:</span>{' '}
            {new Set([...flhas.map((f) => f.location), ...incidents.map((i) => i.location)]).size} unique locations
          </p>
          <p className="text-xs text-slate-400">
            Production: wire company hierarchy and site master data to your backend (e.g. Supabase).
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader title="Notifications" description="Alert preferences" />
        <CardContent className="space-y-3">
          {(
            [
              ['emailAlerts', 'Email alerts for high-risk FLHAs'],
              ['weeklyDigest', 'Weekly safety digest'],
              ['incidentEscalation', 'Incident escalation notifications'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 px-4 py-3">
              <span className="text-sm font-medium text-navy-900">{label}</span>
              <input
                type="checkbox"
                className="h-4 w-4 accent-teal-600"
                checked={notes[key]}
                onChange={(e) => setNotes({ ...notes, [key]: e.target.checked })}
              />
            </label>
          ))}
          <Button onClick={saveNotifications}>Save preferences</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader
          title="Plan"
          description="Self-serve accounts start on Trial"
          action={<Badge variant="teal">{planLabel(user?.plan)}</Badge>}
        />
        <CardContent className="space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Current plan: <strong>{planLabel(user?.plan)}</strong>
            {canUseRealAI(user) ? (
              <span className="text-teal-700 dark:text-teal-400"> · Real AI extraction enabled</span>
            ) : (
              <span className="text-slate-500"> · Simulated extraction only</span>
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => onNavigate('pricing')}>
              View plans
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                window.location.href =
                  'mailto:sales@dynamicrisksafety.com?subject=Dynamic%20Risk%20Safety%20upgrade'
              }}
            >
              <Mail className="h-4 w-4" /> Contact sales
            </Button>
          </div>
          <p className="text-xs text-slate-400">
            Paid upgrades are handled offline — no card checkout in this app build.
          </p>
        </CardContent>
      </Card>

      <Card className="border-red-200">
        <CardHeader title="Data management" description="Danger zone" />
        <CardContent>
          <p className="mb-3 text-sm text-slate-600">
            Clear all FLHAs, incidents, uploads, and activity from local storage ({flhas.length} FLHAs,{' '}
            {incidents.length} incidents).
          </p>
          <Button
            variant="danger"
            onClick={() => {
              if (confirm('Clear all safety data? This cannot be undone.')) clearAllData()
            }}
          >
            <Trash2 className="h-4 w-4" /> Clear all data
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
