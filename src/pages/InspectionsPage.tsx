import { useMemo, useState } from 'react'
import { ClipboardCheck, Play, CheckCircle2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { FormWizardModal } from '@/components/forms/FormWizards'
import { useData } from '@/context/DataContext'
import type { InspectionRecord, InspectionStatus } from '@/types'
import { cn, formatDate } from '@/lib/utils'
import { toast } from 'sonner'

const statusStyle: Record<InspectionStatus, string> = {
  Pending: 'bg-slate-100 text-slate-700',
  'In Progress': 'bg-teal-50 text-teal-800 ring-1 ring-teal-200',
  Active: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  Complete: 'bg-emerald-50 text-emerald-800',
  Overdue: 'bg-red-50 text-red-700 ring-1 ring-red-200',
}

export function InspectionsPage({ onLoadSample }: { onLoadSample: () => void }) {
  const { inspections, updateInspection, kpis } = useData()
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState<InspectionRecord | null>(null)
  const [wizardOpen, setWizardOpen] = useState(false)

  const rows = useMemo(() => {
    let list = [...inspections]
    if (filter !== 'all') list = list.filter((i) => i.status === filter)
    return list.sort((a, b) => {
      const order = { Overdue: 0, Pending: 1, Active: 2, 'In Progress': 3, Complete: 4 }
      return (order[a.status] ?? 5) - (order[b.status] ?? 5)
    })
  }, [inspections, filter])

  const startInspection = (insp: InspectionRecord) => {
    updateInspection(insp.id, {
      status: 'In Progress',
      progress: Math.max(insp.progress, 10),
      startedAt: new Date().toISOString().slice(0, 10),
    })
    toast.success(`Started: ${insp.title}`)
  }

  const completeInspection = (insp: InspectionRecord) => {
    updateInspection(insp.id, {
      status: 'Complete',
      progress: 100,
      completedAt: new Date().toISOString().slice(0, 10),
    })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-navy-900">HSE Field Inspections</h2>
          <p className="text-sm text-slate-500">
            Focus inspections · {kpis.inspectionsInProgress} in progress · {kpis.inspectionCompletionRate}% complete
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={filter} onChange={(e) => setFilter(e.target.value)} className="w-40">
            <option value="all">All statuses</option>
            {['Pending', 'In Progress', 'Active', 'Overdue', 'Complete'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
          <Button onClick={() => setWizardOpen(true)}>Fill Focus Inspection</Button>
        </div>
      </div>

      {/* In-progress strip like dashboard */}
      {inspections.some((i) => i.status === 'In Progress' || i.status === 'Active') && (
        <Card>
          <CardContent className="p-5">
            <p className="mb-3 text-sm font-semibold text-navy-900">HSE field inspections in progress</p>
            <div className="space-y-3">
              {inspections
                .filter((i) => i.status === 'In Progress' || i.status === 'Active')
                .map((i) => (
                  <div key={i.id}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-navy-800">{i.title}</span>
                      <span className="tabular-nums text-slate-500">{i.progress}% · {i.status}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all',
                          i.status === 'Active' ? 'bg-amber-500' : 'bg-teal-600'
                        )}
                        style={{ width: `${i.progress}%` }}
                      />
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="overflow-x-auto p-0">
          {rows.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="No inspections yet"
              description="Load sample field data or create a focus HSE inspection."
              actionLabel="Load Sample Dataset"
              onAction={onLoadSample}
            />
          ) : (
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3 font-semibold">Inspection</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Location</th>
                  <th className="px-4 py-3 font-semibold">Progress</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Due</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((i) => (
                  <tr
                    key={i.id}
                    className="border-b border-slate-50 hover:bg-teal-50/30"
                  >
                    <td className="px-4 py-3">
                      <button type="button" className="text-left font-medium text-navy-900 hover:text-teal-700" onClick={() => setSelected(i)}>
                        {i.title}
                      </button>
                      <p className="text-xs text-slate-500">{i.assignedTo}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{i.category}</td>
                    <td className="px-4 py-3 text-slate-600">{String(i.location).split('—')[0]}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full bg-teal-600" style={{ width: `${i.progress}%` }} />
                        </div>
                        <span className="tabular-nums text-xs text-slate-500">{i.progress}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', statusStyle[i.status])}>
                        {i.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(i.dueDate)}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        {i.status !== 'Complete' && i.status !== 'In Progress' && (
                          <Button size="sm" variant="ghost" onClick={() => startInspection(i)} title="Start">
                            <Play className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {i.status !== 'Complete' && (
                          <Button size="sm" variant="soft" onClick={() => completeInspection(i)} title="Complete">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.title} description="Focus HSE inspection detail" size="lg">
        {selected && (
          <div className="space-y-3 p-6 text-sm">
            <div className="flex flex-wrap gap-2">
              <Badge variant="teal">{selected.category}</Badge>
              <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', statusStyle[selected.status])}>
                {selected.status}
              </span>
              <Badge variant="outline">Priority: {selected.priority}</Badge>
            </div>
            <p><span className="font-semibold text-navy-900">Location:</span> {selected.location}</p>
            <p><span className="font-semibold text-navy-900">Assigned:</span> {selected.assignedTo}</p>
            <p><span className="font-semibold text-navy-900">Progress:</span> {selected.progress}%</p>
            <p><span className="font-semibold text-navy-900">Findings:</span> {selected.findings}</p>
            {selected.notes && <p className="text-slate-600">{selected.notes}</p>}
            {selected.checklist && selected.checklist.length > 0 && (
              <div className="rounded-xl border border-slate-100">
                <p className="border-b border-slate-100 px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Checklist responses
                </p>
                <ul className="max-h-60 divide-y divide-slate-50 overflow-y-auto">
                  {selected.checklist.map((c) => (
                    <li key={c.id} className="flex items-start gap-2 px-3 py-2 text-xs">
                      <span
                        className={cn(
                          'mt-0.5 shrink-0 rounded px-1.5 py-0.5 font-bold uppercase',
                          c.response === 'yes' && 'bg-emerald-100 text-emerald-800',
                          c.response === 'no' && 'bg-red-100 text-red-800',
                          c.response === 'deficiency' && 'bg-orange-100 text-orange-800',
                          c.response === 'na' && 'bg-slate-100 text-slate-600',
                          !c.response && 'bg-slate-50 text-slate-400'
                        )}
                      >
                        {c.response || '—'}
                      </span>
                      <span className="text-slate-700">{c.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              {selected.status !== 'Complete' && (
                <>
                  <Button size="sm" onClick={() => { startInspection(selected); setSelected(null) }}>Start / Resume</Button>
                  <Button size="sm" variant="soft" onClick={() => { completeInspection(selected); setSelected(null) }}>Mark complete</Button>
                </>
              )}
              <Button size="sm" variant="ghost" onClick={() => setSelected(null)}>Close</Button>
            </div>
          </div>
        )}
      </Modal>

      <FormWizardModal kind="inspection" open={wizardOpen} onClose={() => setWizardOpen(false)} />
    </div>
  )
}
