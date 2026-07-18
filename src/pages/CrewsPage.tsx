import { useMemo, useState } from 'react'
import {
  Check,
  Copy,
  LogOut,
  RefreshCw,
  UserPlus,
  Users,
} from 'lucide-react'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { useAuth } from '@/context/AuthContext'
import type { CrewRole } from '@/types'
import { cn, formatDate } from '@/lib/utils'
import { toast } from 'sonner'

export function CrewsPage() {
  const {
    user,
    crews,
    activeCrew,
    createCrew,
    joinCrew,
    leaveCrew,
    setActiveCrew,
    updateMemberRole,
    refreshJoinCode,
  } = useAuth()

  const [createForm, setCreateForm] = useState({ name: '', project: '' })
  const [joinCode, setJoinCode] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const selected = useMemo(() => {
    const id = selectedId || activeCrew?.id || crews[0]?.id
    return crews.find((c) => c.id === id) || null
  }, [crews, selectedId, activeCrew])

  const myMembership = selected?.members.find((m) => m.userId === user?.id && m.status === 'active')
  const isLead = myMembership?.role === 'Lead' || myMembership?.role === 'Supervisor'
  const activeMembers = selected?.members.filter((m) => m.status === 'active') || []

  const onCreate = (e: React.FormEvent) => {
    e.preventDefault()
    const crew = createCrew(createForm)
    if (crew) {
      setCreateForm({ name: '', project: '' })
      setSelectedId(crew.id)
    }
  }

  const onJoin = (e: React.FormEvent) => {
    e.preventDefault()
    if (joinCrew(joinCode)) {
      setJoinCode('')
    }
  }

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code)
      toast.success('Join code copied')
    } catch {
      toast.message(code)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-navy-900">Crews</h2>
        <p className="text-sm text-slate-500">
          Create a crew or join with a code. Members participate in shared tailgates and submit personal FLHAs.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Create a crew" description="You become the crew lead and get a join code" />
          <CardContent>
            <form onSubmit={onCreate} className="grid gap-3 sm:grid-cols-2">
              <Field label="Crew name" className="sm:col-span-2">
                <Input
                  required
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  placeholder="e.g. Spread 4 — Excavation Crew B"
                />
              </Field>
              <Field label="Project / site" className="sm:col-span-2">
                <Input
                  value={createForm.project}
                  onChange={(e) => setCreateForm({ ...createForm, project: e.target.value })}
                  placeholder="Optional"
                />
              </Field>
              <div className="sm:col-span-2">
                <Button type="submit">
                  <Users className="h-4 w-4" /> Create crew
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="Join a crew" description="Enter the 6-character code from your lead" />
          <CardContent>
            <form onSubmit={onJoin} className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <Field label="Join code" className="flex-1">
                <Input
                  required
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
                  placeholder="ABC123"
                  className="font-mono tracking-widest uppercase"
                />
              </Field>
              <Button type="submit" className="sm:mb-0">
                <UserPlus className="h-4 w-4" /> Join
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {crews.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Users className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 font-semibold text-navy-900">No crews yet</p>
            <p className="mt-1 text-sm text-slate-500">
              Create one for your team or ask a supervisor for a join code.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          <Card>
            <CardHeader title="Your crews" />
            <CardContent className="space-y-1 p-2">
              {crews.map((c) => {
                const active = selected?.id === c.id
                const isActiveWork = user?.activeCrewId === c.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    className={cn(
                      'flex w-full flex-col rounded-xl px-3 py-2.5 text-left transition',
                      active ? 'bg-navy-900 text-white' : 'hover:bg-slate-50'
                    )}
                  >
                    <span className="text-sm font-semibold">{c.name}</span>
                    <span className={cn('text-xs', active ? 'text-teal-300' : 'text-slate-500')}>
                      {c.members.filter((m) => m.status === 'active').length} members
                      {isActiveWork ? ' · Active' : ''}
                    </span>
                  </button>
                )
              })}
            </CardContent>
          </Card>

          {selected && (
            <div className="space-y-4">
              <Card>
                <CardContent className="p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-navy-900">{selected.name}</h3>
                        {user?.activeCrewId === selected.id && <Badge variant="teal">Active for field work</Badge>}
                      </div>
                      <p className="mt-1 text-sm text-slate-500">
                        {selected.company}
                        {selected.project ? ` · ${selected.project}` : ''}
                      </p>
                      <p className="mt-2 text-xs text-slate-400">
                        Created {formatDate(selected.createdAt)} · Your role:{' '}
                        <span className="font-semibold text-navy-800">{myMembership?.role || '—'}</span>
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {user?.activeCrewId !== selected.id && (
                        <Button size="sm" variant="soft" onClick={() => setActiveCrew(selected.id)}>
                          <Check className="h-3.5 w-3.5" /> Use for field work
                        </Button>
                      )}
                      <Button size="sm" variant="outline" onClick={() => leaveCrew(selected.id)}>
                        <LogOut className="h-3.5 w-3.5" /> Leave
                      </Button>
                    </div>
                  </div>

                  <div className="mt-5 rounded-2xl border border-dashed border-teal-200 bg-teal-50/50 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-teal-700">Join code</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <span className="font-mono text-2xl font-bold tracking-[0.25em] text-navy-900">
                        {selected.joinCode}
                      </span>
                      <Button size="sm" variant="outline" onClick={() => copyCode(selected.joinCode)}>
                        <Copy className="h-3.5 w-3.5" /> Copy
                      </Button>
                      {myMembership?.role === 'Lead' && (
                        <Button size="sm" variant="ghost" onClick={() => refreshJoinCode(selected.id)}>
                          <RefreshCw className="h-3.5 w-3.5" /> New code
                        </Button>
                      )}
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      Share this code with crew members so they can join on their own accounts.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader
                  title="Members"
                  description={`${activeMembers.length} active — each submits their own FLHAs and can sign tailgates`}
                />
                <CardContent className="overflow-x-auto p-0">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                        <th className="px-5 py-3 font-semibold">Name</th>
                        <th className="px-5 py-3 font-semibold">Email</th>
                        <th className="px-5 py-3 font-semibold">Role</th>
                        <th className="px-5 py-3 font-semibold">Joined</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeMembers.map((m) => (
                        <tr key={m.userId} className="border-b border-slate-50">
                          <td className="px-5 py-3 font-medium text-navy-900">
                            {m.name}
                            {m.userId === user?.id && (
                              <span className="ml-2 text-xs font-normal text-teal-700">(you)</span>
                            )}
                          </td>
                          <td className="px-5 py-3 text-slate-600">{m.email}</td>
                          <td className="px-5 py-3">
                            {isLead && m.userId !== user?.id ? (
                              <Select
                                value={m.role}
                                className="h-8 w-32 text-xs"
                                onChange={(e) =>
                                  updateMemberRole(selected.id, m.userId, e.target.value as CrewRole)
                                }
                              >
                                {(['Lead', 'Supervisor', 'Member'] as CrewRole[]).map((r) => (
                                  <option key={r} value={r}>
                                    {r}
                                  </option>
                                ))}
                              </Select>
                            ) : (
                              <Badge variant="outline">{m.role}</Badge>
                            )}
                          </td>
                          <td className="px-5 py-3 text-slate-500">{formatDate(m.joinedAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
