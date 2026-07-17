import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Cloud,
  FileText,
  MapPin,
  Radio,
  Wifi,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Field, Input, Select, Textarea } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { useData } from '@/context/DataContext'
import { useAuth } from '@/context/AuthContext'
import { FIELD_PROJECTS, LOCATIONS } from '@/data/constants'
import type { AppView } from '@/types'
import { cn, formatDate } from '@/lib/utils'

/**
 * Field Safety Hub — mirrors Gemini Toughbook field app:
 * Active Tailgate/FLHA · Focus HSE Inspection · Incident & Event Report · Field Forms
 */
export function FieldSafetyPage({ onNavigate }: { onNavigate: (v: AppView) => void }) {
  const {
    activeProject,
    setActiveProject,
    tailgates,
    inspections,
    incidents,
    addTailgate,
    kpis,
    loadSampleData,
  } = useData()
  const { user } = useAuth()
  const [tailgateOpen, setTailgateOpen] = useState(false)
  const [tgForm, setTgForm] = useState({
    zone: 'Zone A',
    location: LOCATIONS[0] as string,
    attendees: 8,
    topics: 'Kill radius, utility locates, travel lanes',
    notes: '',
  })

  const lastTailgate = tailgates[0]
  const pendingInsp = inspections.filter((i) => i.status === 'Pending' || i.status === 'Overdue')
  const inProgressInsp = inspections.filter(
    (i) => i.status === 'In Progress' || i.status === 'Active'
  )
  const myIncidents = incidents.slice(0, 5)

  const startTailgate = (e: React.FormEvent) => {
    e.preventDefault()
    const now = new Date()
    addTailgate({
      project: activeProject,
      zone: tgForm.zone,
      location: tgForm.location,
      date: now.toISOString().slice(0, 10),
      time: now.toTimeString().slice(0, 5),
      facilitator: user?.name || 'Field Lead',
      attendees: tgForm.attendees,
      topics: tgForm.topics.split(',').map((t) => t.trim()).filter(Boolean),
      hazardsDiscussed: [],
      status: 'Complete',
      syncStatus: 'Online',
      notes: tgForm.notes || `Tailgate complete — ${tgForm.zone}`,
    })
    setTailgateOpen(false)
  }

  const empty = tailgates.length === 0 && inspections.length === 0

  return (
    <div className="space-y-6">
      {/* Project header — field tablet style */}
      <div className="dark-panel overflow-hidden rounded-2xl p-5 text-white shadow-lg ring-1 ring-navy-900/20 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-400">
              <Radio className="h-3.5 w-3.5" /> DRS Field Safety
            </div>
            <h2 className="mt-1 text-xl font-bold sm:text-2xl">Field Operations Hub</h2>
            <p className="mt-1 text-sm text-slate-300">
              Tailgates, focus inspections, and incident capture — online in the field.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs ring-1 ring-white/10">
              <Wifi className="h-3.5 w-3.5 text-teal-400" />
              <span className="font-semibold text-teal-300">Sync: Online</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs ring-1 ring-white/10">
              <span className="font-medium text-slate-300">{user?.name?.split(' ').map((n) => n[0]).join('') || 'FW'}</span>
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Active project
            </label>
            <select
              value={activeProject}
              onChange={(e) => setActiveProject(e.target.value)}
              className="h-10 w-full rounded-xl border border-white/15 bg-white/10 px-3 text-sm font-semibold text-white focus:border-teal-400 focus:outline-none"
            >
              {FIELD_PROJECTS.map((p) => (
                <option key={p} value={p} className="bg-navy-900 text-white">
                  {p}
                </option>
              ))}
            </select>
          </div>
          {empty && (
            <Button size="sm" variant="soft" onClick={loadSampleData}>
              Load field sample data
            </Button>
          )}
        </div>
      </div>

      {/* Three primary modules — Gemini tablet cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="h-full overflow-hidden border-navy-900/10 bg-gradient-to-b from-navy-900 to-navy-800 text-white shadow-lg">
            <CardContent className="flex h-full flex-col p-5">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-500/20 text-teal-400 ring-1 ring-teal-400/30">
                <MapPin className="h-6 w-6" />
              </div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-teal-400">
                Active Tailgate / FLHA
              </p>
              <h3 className="mt-1 text-lg font-bold">Start Tailgate</h3>
              <p className="mt-2 flex-1 text-sm text-slate-300">
                Pre-task briefing with crew hazards, controls, and zone sign-off.
              </p>
              <div className="mt-4 space-y-1.5 rounded-xl bg-white/5 px-3 py-2.5 text-xs ring-1 ring-white/10">
                <p>
                  <span className="text-slate-400">Last tailgate:</span>{' '}
                  <span className="font-semibold text-teal-300">
                    {lastTailgate
                      ? `${lastTailgate.zone} — ${lastTailgate.status}`
                      : 'None yet'}
                  </span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Cloud className="h-3.5 w-3.5 text-teal-400" />
                  Sync status:{' '}
                  <span className="font-semibold text-emerald-400">
                    {lastTailgate?.syncStatus || 'Online'}
                  </span>
                </p>
              </div>
              <Button className="mt-4 w-full" onClick={() => setTailgateOpen(true)}>
                Start Tailgate
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Card className="h-full overflow-hidden border-navy-900/10 bg-gradient-to-b from-navy-900 to-navy-800 text-white shadow-lg">
            <CardContent className="flex h-full flex-col p-5">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-500/20 text-teal-400 ring-1 ring-teal-400/30">
                <ClipboardCheck className="h-6 w-6" />
              </div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-teal-400">
                Focus HSE Inspection
              </p>
              <h3 className="mt-1 text-lg font-bold">Conduct Focus Inspection</h3>
              <p className="mt-2 text-sm text-slate-300">Targeted inspections by hazard discipline.</p>
              <div className="mt-4 flex-1 space-y-1.5 rounded-xl bg-white/5 px-3 py-2.5 text-xs ring-1 ring-white/10">
                <p className="font-semibold text-white">
                  Pending inspections ({pendingInsp.length + inProgressInsp.length})
                </p>
                {pendingInsp.length + inProgressInsp.length === 0 ? (
                  <p className="text-slate-400">No pending items — load sample or create one</p>
                ) : (
                  [...inProgressInsp, ...pendingInsp].slice(0, 3).map((i) => (
                    <p key={i.id} className="flex justify-between gap-2 text-slate-300">
                      <span className="truncate">{i.title.split('(')[0].trim()}</span>
                      <span className="shrink-0 text-teal-400">({i.progress}%)</span>
                    </p>
                  ))
                )}
              </div>
              <Button className="mt-4 w-full" variant="soft" onClick={() => onNavigate('inspections')}>
                Open Inspections
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="h-full overflow-hidden border-navy-900/10 bg-gradient-to-b from-navy-900 to-navy-800 text-white shadow-lg">
            <CardContent className="flex h-full flex-col p-5">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-orange-500/20 text-orange-400 ring-1 ring-orange-400/30">
                <Camera className="h-6 w-6" />
              </div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-orange-400">
                Incident & Event Report
              </p>
              <h3 className="mt-1 text-lg font-bold">Submit Incident / Event</h3>
              <p className="mt-2 text-sm text-slate-300">
                Dynamic real-time reporting to investigation logic.
              </p>
              <div className="mt-4 flex-1 space-y-1.5 rounded-xl bg-white/5 px-3 py-2.5 text-xs ring-1 ring-white/10">
                <p className="font-semibold text-white">My submissions ({myIncidents.length})</p>
                {myIncidents.length === 0 ? (
                  <p className="text-slate-400">No reports yet</p>
                ) : (
                  myIncidents.slice(0, 2).map((inc) => (
                    <p key={inc.id} className="truncate text-slate-300">
                      {inc.type} · {String(inc.location).split('—')[0].trim()}
                    </p>
                  ))
                )}
              </div>
              <div className="mt-4 flex gap-2">
                <Button className="flex-1" variant="orange" onClick={() => onNavigate('upload')}>
                  Report
                </Button>
                <Button className="flex-1 border-white/20 bg-white/5 text-white hover:bg-white/10" variant="outline" onClick={() => onNavigate('incidents')}>
                  Log
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Bottom field nav cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onNavigate('field-forms')}
          className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
            <FileText className="h-6 w-6" />
          </div>
          <div>
            <p className="font-bold text-navy-900">Field Forms</p>
            <p className="text-sm text-slate-500">FLHA, JSA, permits, checklists, observation cards</p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('inspections')}
          className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900 text-teal-400">
            <ClipboardCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="font-bold text-navy-900">HSE Field Inspections</p>
            <p className="text-sm text-slate-500">
              {kpis.inspectionsInProgress} in progress · {kpis.pendingInspections} pending
            </p>
          </div>
        </button>
      </div>

      {/* Recent tailgates */}
      <Card>
        <CardContent className="p-0">
          <div className="border-b border-slate-100 px-5 py-4">
            <h3 className="text-sm font-semibold text-navy-900">Recent tailgates</h3>
            <p className="text-xs text-slate-500">Synced field briefings for {activeProject}</p>
          </div>
          {tailgates.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">
              No tailgates yet — start one above or load sample data.
            </p>
          ) : (
            <ul className="divide-y divide-slate-50">
              {tailgates.slice(0, 6).map((t) => (
                <li key={t.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <CheckCircle2
                    className={cn(
                      'h-4 w-4 shrink-0',
                      t.status === 'Complete' ? 'text-teal-600' : 'text-amber-500'
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-navy-900">
                      {t.zone} · {t.project}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDate(t.date)} {t.time} · {t.attendees} attendees · {t.facilitator}
                    </p>
                  </div>
                  <Badge variant="teal">{t.syncStatus}</Badge>
                  <StatusBadge status={t.status === 'Complete' ? 'completed' : 'processing'} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Modal
        open={tailgateOpen}
        onClose={() => setTailgateOpen(false)}
        title="Start Tailgate / FLHA"
        description={`Project: ${activeProject}`}
        size="md"
      >
        <form onSubmit={startTailgate} className="grid gap-4 p-6 sm:grid-cols-2">
          <Field label="Zone">
            <Input value={tgForm.zone} onChange={(e) => setTgForm({ ...tgForm, zone: e.target.value })} required />
          </Field>
          <Field label="Attendees">
            <Input
              type="number"
              min={1}
              value={tgForm.attendees}
              onChange={(e) => setTgForm({ ...tgForm, attendees: Number(e.target.value) })}
            />
          </Field>
          <Field label="Location" className="sm:col-span-2">
            <Select value={tgForm.location} onChange={(e) => setTgForm({ ...tgForm, location: e.target.value })}>
              {LOCATIONS.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </Select>
          </Field>
          <Field label="Topics discussed" className="sm:col-span-2">
            <Input
              value={tgForm.topics}
              onChange={(e) => setTgForm({ ...tgForm, topics: e.target.value })}
              placeholder="Comma-separated topics"
            />
          </Field>
          <Field label="Notes" className="sm:col-span-2">
            <Textarea value={tgForm.notes} onChange={(e) => setTgForm({ ...tgForm, notes: e.target.value })} />
          </Field>
          <div className="sm:col-span-2 flex gap-2">
            <Button type="submit">Complete & Sync Online</Button>
            <Button type="button" variant="ghost" onClick={() => setTailgateOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
