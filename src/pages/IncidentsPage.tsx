import { useMemo, useState } from 'react'
import { Plus, Search, ShieldAlert, Trash2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input, Select, Field, Textarea } from '@/components/ui/Input'
import { SeverityBadge, StatusBadge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { FormWizardModal } from '@/components/forms/FormWizards'
import { useData } from '@/context/DataContext'
import { INCIDENT_TYPES, LOCATIONS } from '@/data/constants'
import type { IncidentRecord, IncidentStatus, IncidentType } from '@/types'
import { formatDate } from '@/lib/utils'
import { toast } from 'sonner'

export function IncidentsPage({ onLoadSample }: { onLoadSample: () => void }) {
  const { incidents, updateIncident, deleteIncident } = useData()
  const [q, setQ] = useState('')
  const [type, setType] = useState('all')
  const [status, setStatus] = useState('all')
  const [selected, setSelected] = useState<IncidentRecord | null>(null)
  const [wizardOpen, setWizardOpen] = useState(false)

  const rows = useMemo(() => {
    let list = [...incidents]
    if (q) {
      const s = q.toLowerCase()
      list = list.filter(
        (i) =>
          i.description.toLowerCase().includes(s) ||
          String(i.location).toLowerCase().includes(s) ||
          i.type.toLowerCase().includes(s) ||
          i.rootCause.toLowerCase().includes(s)
      )
    }
    if (type !== 'all') list = list.filter((i) => i.type === type)
    if (status !== 'all') list = list.filter((i) => i.status === status)
    list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    return list
  }, [incidents, q, type, status])

  const save = () => {
    if (!selected) return
    updateIncident(selected.id, selected)
    toast.success('Incident updated')
    setSelected(null)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input className="pl-9" placeholder="Search incidents…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select value={type} onChange={(e) => setType(e.target.value)} className="sm:w-48">
          <option value="all">All types</option>
          {INCIDENT_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </Select>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="sm:w-48">
          <option value="all">All statuses</option>
          {['Open', 'Under Investigation', 'Corrective Actions', 'Closed'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </Select>
        <Button onClick={() => setWizardOpen(true)}>
          <Plus className="h-4 w-4" /> New investigation
        </Button>
      </div>

      <Card>
        <CardContent className="overflow-x-auto p-0">
          {rows.length === 0 ? (
            <EmptyState
              icon={ShieldAlert}
              title="No incidents found"
              description="Load sample data or log incidents in Upload Center."
              actionLabel="Load Sample Dataset"
              onAction={onLoadSample}
            />
          ) : (
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Location</th>
                  <th className="px-4 py-3 font-semibold">Description</th>
                  <th className="px-4 py-3 font-semibold">Severity</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((inc) => (
                  <tr
                    key={inc.id}
                    className="cursor-pointer border-b border-slate-50 transition hover:bg-orange-50/30"
                    onClick={() => setSelected({ ...inc })}
                  >
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {formatDate(inc.date)} {inc.time}
                    </td>
                    <td className="px-4 py-3 font-medium text-navy-900">{inc.type}</td>
                    <td className="px-4 py-3 text-slate-600">{String(inc.location).split('—')[0]}</td>
                    <td className="max-w-xs truncate px-4 py-3 text-slate-500">{inc.description}</td>
                    <td className="px-4 py-3"><SeverityBadge severity={inc.severity} /></td>
                    <td className="px-4 py-3"><StatusBadge status={inc.status} /></td>
                    <td className="px-4 py-3 tabular-nums text-slate-600">{inc.openActions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title="Incident detail"
        description={selected ? `${selected.type} · ${formatDate(selected.date)}` : undefined}
        size="lg"
      >
        {selected && (
          <div className="space-y-4 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Type">
                <Select value={selected.type} onChange={(e) => setSelected({ ...selected, type: e.target.value as IncidentType })}>
                  {INCIDENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
              </Field>
              <Field label="Status">
                <Select value={selected.status} onChange={(e) => setSelected({ ...selected, status: e.target.value as IncidentStatus })}>
                  {['Open', 'Under Investigation', 'Corrective Actions', 'Closed'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Location">
                <Select value={selected.location} onChange={(e) => setSelected({ ...selected, location: e.target.value })}>
                  {LOCATIONS.map((l) => <option key={l} value={l}>{l}</option>)}
                </Select>
              </Field>
              <Field label="Severity">
                <Select value={selected.severity} onChange={(e) => setSelected({ ...selected, severity: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                </Select>
              </Field>
              <Field label="Open actions">
                <Input type="number" min={0} value={selected.openActions} onChange={(e) => setSelected({ ...selected, openActions: Number(e.target.value) })} />
              </Field>
              <Field label="Reported by">
                <Input value={selected.reportedBy} onChange={(e) => setSelected({ ...selected, reportedBy: e.target.value })} />
              </Field>
            </div>
            <Field label="Description">
              <Textarea value={selected.description} onChange={(e) => setSelected({ ...selected, description: e.target.value })} />
            </Field>
            <Field label="Root cause">
              <Textarea value={selected.rootCause} onChange={(e) => setSelected({ ...selected, rootCause: e.target.value })} />
            </Field>
            <Field label="Corrective actions">
              <Textarea value={selected.correctiveActions} onChange={(e) => setSelected({ ...selected, correctiveActions: e.target.value })} />
            </Field>
            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              <Button onClick={save}>Save changes</Button>
              <Button variant="danger" onClick={() => { deleteIncident(selected.id); setSelected(null) }}>
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
              <Button variant="ghost" onClick={() => setSelected(null)}>Cancel</Button>
            </div>
          </div>
        )}
      </Modal>

      <FormWizardModal kind="incident" open={wizardOpen} onClose={() => setWizardOpen(false)} />
    </div>
  )
}
