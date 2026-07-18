import { useMemo, useState } from 'react'
import { Search, Trash2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input, Select, Field, Textarea } from '@/components/ui/Input'
import { RiskBadge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { ClipboardList } from 'lucide-react'
import { useData } from '@/context/DataContext'
import { useAuth } from '@/context/AuthContext'
import { LOCATIONS } from '@/data/constants'
import type { FLHARecord } from '@/types'
import { formatDate, riskScore } from '@/lib/utils'
import { toast } from 'sonner'

export function FLHALogPage({ onLoadSample }: { onLoadSample: () => void }) {
  const { flhas, updateFLHA, deleteFLHA } = useData()
  const { user, activeCrew } = useAuth()
  const [q, setQ] = useState('')
  const [location, setLocation] = useState('all')
  const [scope, setScope] = useState<'all' | 'mine' | 'crew'>('all')
  const [sort, setSort] = useState<'date' | 'risk'>('date')
  const [selected, setSelected] = useState<FLHARecord | null>(null)

  const rows = useMemo(() => {
    let list = [...flhas]
    if (scope === 'mine' && user) {
      list = list.filter((f) => f.userId === user.id || f.userEmail === user.email)
    } else if (scope === 'crew' && activeCrew) {
      list = list.filter((f) => f.crewId === activeCrew.id || f.crew === activeCrew.name)
    }
    if (q) {
      const s = q.toLowerCase()
      list = list.filter(
        (f) =>
          f.task.toLowerCase().includes(s) ||
          String(f.location).toLowerCase().includes(s) ||
          f.crew.toLowerCase().includes(s) ||
          (f.userName || '').toLowerCase().includes(s) ||
          f.hazards.some((h) => h.toLowerCase().includes(s))
      )
    }
    if (location !== 'all') list = list.filter((f) => f.location === location)
    list.sort((a, b) => {
      if (sort === 'risk') return riskScore(b.likelihood, b.severity) - riskScore(a.likelihood, a.severity)
      return new Date(b.date).getTime() - new Date(a.date).getTime()
    })
    return list
  }, [flhas, q, location, sort, scope, user, activeCrew])

  const save = () => {
    if (!selected) return
    updateFLHA(selected.id, selected)
    toast.success('FLHA updated')
    setSelected(null)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input className="pl-9" placeholder="Search task, location, hazard…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select value={scope} onChange={(e) => setScope(e.target.value as typeof scope)} className="sm:w-44">
          <option value="all">All submissions</option>
          <option value="mine">My FLHAs</option>
          <option value="crew">Active crew</option>
        </Select>
        <Select value={location} onChange={(e) => setLocation(e.target.value)} className="sm:w-56">
          <option value="all">All locations</option>
          {LOCATIONS.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </Select>
        <Select value={sort} onChange={(e) => setSort(e.target.value as 'date' | 'risk')} className="sm:w-40">
          <option value="date">Sort by date</option>
          <option value="risk">Sort by risk</option>
        </Select>
      </div>

      <Card>
        <CardContent className="overflow-x-auto p-0">
          {rows.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No FLHAs found"
              description="Load sample data or add assessments in Upload Center."
              actionLabel="Load Sample Dataset"
              onAction={onLoadSample}
            />
          ) : (
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Task</th>
                  <th className="px-4 py-3 font-semibold">Submitted by</th>
                  <th className="px-4 py-3 font-semibold">Location</th>
                  <th className="px-4 py-3 font-semibold">Hazards</th>
                  <th className="px-4 py-3 font-semibold">L×S</th>
                  <th className="px-4 py-3 font-semibold">Risk</th>
                  <th className="px-4 py-3 font-semibold">Shift</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((f) => {
                  const score = riskScore(f.likelihood, f.severity)
                  return (
                    <tr
                      key={f.id}
                      className="cursor-pointer border-b border-slate-50 transition hover:bg-teal-50/40"
                      onClick={() => setSelected({ ...f })}
                    >
                      <td className="px-4 py-3 text-slate-600">{formatDate(f.date)}</td>
                      <td className="px-4 py-3 font-medium text-navy-900">{f.task}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {f.userName || f.supervisor || '—'}
                        {f.crewName || f.crew ? (
                          <span className="block text-xs text-slate-400">{f.crewName || f.crew}</span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{String(f.location).split('—')[0]}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">{f.hazards.slice(0, 2).join(', ')}{f.hazards.length > 2 ? '…' : ''}</td>
                      <td className="px-4 py-3 tabular-nums text-slate-600">{f.likelihood}×{f.severity}</td>
                      <td className="px-4 py-3"><RiskBadge score={score} /></td>
                      <td className="px-4 py-3 text-slate-500">{f.shift}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title="FLHA detail"
        description={selected ? `${selected.task} · ${formatDate(selected?.date || '')}` : undefined}
        size="lg"
      >
        {selected && (
          <div className="space-y-4 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Task">
                <Input value={selected.task} onChange={(e) => setSelected({ ...selected, task: e.target.value })} />
              </Field>
              <Field label="Location">
                <Select value={selected.location} onChange={(e) => setSelected({ ...selected, location: e.target.value })}>
                  {LOCATIONS.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Crew">
                <Input value={selected.crew} onChange={(e) => setSelected({ ...selected, crew: e.target.value })} />
              </Field>
              <Field label="Supervisor">
                <Input value={selected.supervisor} onChange={(e) => setSelected({ ...selected, supervisor: e.target.value })} />
              </Field>
              <Field label="Likelihood">
                <Select value={selected.likelihood} onChange={(e) => setSelected({ ...selected, likelihood: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                </Select>
              </Field>
              <Field label="Severity">
                <Select value={selected.severity} onChange={(e) => setSelected({ ...selected, severity: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                </Select>
              </Field>
            </div>
            <Field label="Controls">
              <Textarea value={selected.controls} onChange={(e) => setSelected({ ...selected, controls: e.target.value })} />
            </Field>
            <Field label="Hazards">
              <p className="text-sm text-slate-600">{selected.hazards.join(' · ')}</p>
            </Field>
            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              <Button onClick={save}>Save changes</Button>
              <Button
                variant="danger"
                onClick={() => {
                  deleteFLHA(selected.id)
                  setSelected(null)
                }}
              >
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
              <Button variant="ghost" onClick={() => setSelected(null)}>Cancel</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
