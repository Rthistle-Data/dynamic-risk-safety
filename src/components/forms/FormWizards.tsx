import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileWarning,
  HardHat,
  MapPin,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { useData } from '@/context/DataContext'
import { useAuth } from '@/context/AuthContext'
import {
  HAZARD_CATEGORIES,
  INCIDENT_TYPES,
  LOCATIONS,
  PPE_OPTIONS,
  TASKS,
  WEATHER_OPTIONS,
  ZONES,
} from '@/data/constants'
import { checklistForCategory } from '@/data/inspectionChecklists'
import { TAILGATE_TOPICS, topicsBySection } from '@/data/tailgateLibrary'
import type {
  FormWizardKind,
  HazardCategory,
  IncidentType,
  InspectionCategory,
  InspectionChecklistItem,
} from '@/types'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

const CATEGORIES: InspectionCategory[] = [
  'Excavation / Shoring',
  'LOTO Verification',
  'Fall Protection',
  'Confined Space Entry',
  'Critical Path Verification',
  'Hot Work / Welding',
  'Mobile Equipment',
  'Scaffold Safety',
  'Site Conditions',
  'Traffic Management',
  'Hazardous Materials',
  'Other',
]

const RESPONSE_OPTIONS: { value: InspectionChecklistItem['response']; label: string; color: string }[] = [
  { value: 'yes', label: 'Yes', color: 'bg-emerald-600 text-white ring-emerald-600' },
  { value: 'no', label: 'No', color: 'bg-red-600 text-white ring-red-600' },
  { value: 'na', label: 'N/A', color: 'bg-slate-500 text-white ring-slate-500' },
  { value: 'deficiency', label: 'Def', color: 'bg-orange-500 text-white ring-orange-500' },
]

function StepDots({ step, total }: { step: number; total: number }) {
  return (
    <div className="flex items-center justify-center gap-1.5 py-2">
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className={cn(
            'h-1.5 rounded-full transition-all',
            i === step ? 'w-6 bg-teal-600' : i < step ? 'w-1.5 bg-teal-400' : 'w-1.5 bg-slate-200'
          )}
        />
      ))}
    </div>
  )
}

function ChipMultiSelect({
  options,
  selected,
  onToggle,
  size = 'sm',
}: {
  options: string[]
  selected: string[]
  onToggle: (v: string) => void
  size?: 'sm' | 'md'
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const on = selected.includes(opt)
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onToggle(opt)}
            className={cn(
              'rounded-full font-semibold ring-1 transition active:scale-95',
              size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-sm',
              on
                ? 'bg-teal-600 text-white ring-teal-600'
                : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'
            )}
          >
            {opt}
          </button>
        )
      })}
    </div>
  )
}

/* ───────────────── FLHA Wizard ───────────────── */

function FLHAWizard({ onDone }: { onDone: () => void }) {
  const { addFLHA } = useData()
  const { user, activeCrew } = useAuth()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    location: LOCATIONS[0] as string,
    task: TASKS[0],
    crew: activeCrew?.name || '',
    supervisor: user?.name || '',
    hazards: [] as HazardCategory[],
    likelihood: 3,
    severity: 3,
    residualLikelihood: 2,
    residualSeverity: 2,
    controls: '',
    ppe: [] as string[],
    shift: 'Day' as 'Day' | 'Evening' | 'Night',
    weather: WEATHER_OPTIONS[0] as string,
    notes: '',
  })

  const toggleHazard = (h: string) =>
    setForm((p) => ({
      ...p,
      hazards: p.hazards.includes(h as HazardCategory)
        ? p.hazards.filter((x) => x !== h)
        : [...p.hazards, h as HazardCategory],
    }))
  const togglePpe = (v: string) =>
    setForm((p) => ({
      ...p,
      ppe: p.ppe.includes(v) ? p.ppe.filter((x) => x !== v) : [...p.ppe, v],
    }))

  const submit = () => {
    if (!form.hazards.length) {
      toast.error('Select at least one hazard')
      setStep(1)
      return
    }
    addFLHA({
      ...form,
      crew: form.crew || activeCrew?.name || 'Unassigned crew',
      ppe: form.ppe.join(', ') || 'Standard site PPE',
      source: 'form',
      userId: user?.id,
      userName: user?.name,
      userEmail: user?.email,
      crewId: activeCrew?.id,
      crewName: activeCrew?.name,
    })
    toast.success(user ? `FLHA submitted as ${user.name}` : 'FLHA submitted')
    onDone()
  }

  return (
    <div className="flex flex-col">
      <StepDots step={step} total={3} />
      <div className="space-y-4 p-4 sm:p-6">
        {step === 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {user && (
              <div className="sm:col-span-2 rounded-xl border border-teal-100 bg-teal-50/60 px-3 py-2 text-xs text-teal-900">
                Submitting as <strong>{user.name}</strong>
                {activeCrew ? (
                  <>
                    {' '}
                    · Crew: <strong>{activeCrew.name}</strong>
                  </>
                ) : (
                  <> · No active crew — join one under Crews to share with your team</>
                )}
              </div>
            )}
            <Field label="Date">
              <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </Field>
            <Field label="Shift">
              <Select value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value as typeof form.shift })}>
                <option value="Day">Day</option>
                <option value="Evening">Evening</option>
                <option value="Night">Night</option>
              </Select>
            </Field>
            <Field label="Location" className="sm:col-span-2">
              <Select value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}>
                {LOCATIONS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </Select>
            </Field>
            <Field label="Task" className="sm:col-span-2">
              <Select value={form.task} onChange={(e) => setForm({ ...form, task: e.target.value })}>
                {TASKS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </Select>
            </Field>
            <Field label="Crew">
              <Input value={form.crew} onChange={(e) => setForm({ ...form, crew: e.target.value })} placeholder="Crew name" />
            </Field>
            <Field label="Supervisor">
              <Input value={form.supervisor} onChange={(e) => setForm({ ...form, supervisor: e.target.value })} />
            </Field>
            <Field label="Weather" className="sm:col-span-2">
              <Select value={form.weather} onChange={(e) => setForm({ ...form, weather: e.target.value })}>
                {WEATHER_OPTIONS.map((w) => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </Select>
            </Field>
          </div>
        )}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-600">Hazards (tap to select)</p>
              <ChipMultiSelect options={HAZARD_CATEGORIES} selected={form.hazards} onToggle={toggleHazard} size="md" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Likelihood (initial)">
                <Select value={form.likelihood} onChange={(e) => setForm({ ...form, likelihood: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Severity (initial)">
                <Select value={form.severity} onChange={(e) => setForm({ ...form, severity: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Residual likelihood">
                <Select value={form.residualLikelihood} onChange={(e) => setForm({ ...form, residualLikelihood: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Residual severity">
                <Select value={form.residualSeverity} onChange={(e) => setForm({ ...form, residualSeverity: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </Select>
              </Field>
            </div>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-4">
            <Field label="Controls">
              <Textarea
                value={form.controls}
                onChange={(e) => setForm({ ...form, controls: e.target.value })}
                placeholder="Hierarchy of controls applied…"
                className="min-h-[100px]"
              />
            </Field>
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-600">PPE required</p>
              <ChipMultiSelect options={[...PPE_OPTIONS]} selected={form.ppe} onToggle={togglePpe} />
            </div>
            <Field label="Notes">
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </Field>
          </div>
        )}
      </div>
      <div className="flex gap-2 border-t border-slate-100 p-4">
        {step > 0 ? (
          <Button type="button" variant="ghost" onClick={() => setStep((s) => s - 1)}>
            <ChevronLeft className="h-4 w-4" /> Back
          </Button>
        ) : (
          <Button type="button" variant="ghost" onClick={onDone}>Cancel</Button>
        )}
        <div className="flex-1" />
        {step < 2 ? (
          <Button type="button" onClick={() => setStep((s) => s + 1)}>
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button type="button" onClick={submit}>
            <CheckCircle2 className="h-4 w-4" /> Submit FLHA
          </Button>
        )}
      </div>
    </div>
  )
}

/* ───────────────── Tailgate Wizard ───────────────── */

function TailgateWizard({ onDone }: { onDone: () => void }) {
  const { addTailgate, activeProject } = useData()
  const { user, activeCrew } = useAuth()
  const members = useMemo(
    () => activeCrew?.members.filter((m) => m.status === 'active') || [],
    [activeCrew]
  )
  const [step, setStep] = useState(0)
  const [topicQuery, setTopicQuery] = useState('')
  const [selectedCodes, setSelectedCodes] = useState<string[]>([])
  const [signedIds, setSignedIds] = useState<string[]>(() => (user ? [user.id] : []))
  const [form, setForm] = useState({
    zone: 'Zone A',
    location: LOCATIONS[0] as string,
    attendees: Math.max(members.length, 1),
    hazards: [] as string[],
    stickyHazard: '',
    stickyControl: '',
    notes: '',
    crewSignOff: '',
  })

  const filteredSections = useMemo(() => {
    const q = topicQuery.toLowerCase()
    return topicsBySection()
      .map((sec) => ({
        ...sec,
        topics: sec.topics.filter(
          (t) =>
            !q ||
            t.title.toLowerCase().includes(q) ||
            t.code.toLowerCase().includes(q) ||
            t.summary.toLowerCase().includes(q)
        ),
      }))
      .filter((s) => s.topics.length > 0)
  }, [topicQuery])

  const toggleCode = (code: string) =>
    setSelectedCodes((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]))

  const toggleHazard = (h: string) =>
    setForm((p) => ({
      ...p,
      hazards: p.hazards.includes(h) ? p.hazards.filter((x) => x !== h) : [...p.hazards, h],
    }))

  const toggleSign = (userId: string) =>
    setSignedIds((prev) => (prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]))

  const submit = () => {
    const now = new Date()
    const topicTitles = selectedCodes.map((code) => {
      const t = TAILGATE_TOPICS.find((x) => x.code === code)
      return t ? `${t.code} ${t.title}` : code
    })
    const participants =
      members.length > 0
        ? members.map((m) => ({
            userId: m.userId,
            name: m.name,
            email: m.email,
            signedOff: signedIds.includes(m.userId),
            signedAt: signedIds.includes(m.userId) ? now.toISOString() : undefined,
          }))
        : user
          ? [
              {
                userId: user.id,
                name: user.name,
                email: user.email,
                signedOff: true,
                signedAt: now.toISOString(),
              },
            ]
          : []

    const signedCount = participants.filter((p) => p.signedOff).length
    addTailgate({
      project: activeCrew?.project || activeProject,
      zone: form.zone,
      location: form.location,
      date: now.toISOString().slice(0, 10),
      time: now.toTimeString().slice(0, 5),
      facilitator: user?.name || 'Field Lead',
      facilitatorId: user?.id,
      attendees: members.length ? signedCount || form.attendees : form.attendees,
      topics: topicTitles.length ? topicTitles : ['General site hazards'],
      topicCodes: selectedCodes,
      hazardsDiscussed: form.hazards,
      stickyHazard: form.stickyHazard,
      stickyControl: form.stickyControl,
      crewSignOff:
        form.crewSignOff ||
        (signedCount
          ? `${signedCount}/${participants.length || signedCount} signed`
          : undefined),
      participants,
      crewId: activeCrew?.id,
      crewName: activeCrew?.name,
      status: 'Complete',
      syncStatus: 'Online',
      notes: form.notes,
    })
    onDone()
  }

  return (
    <div className="flex flex-col">
      <StepDots step={step} total={3} />
      <div className="space-y-4 p-4 sm:p-6">
        {step === 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {activeCrew ? (
              <div className="sm:col-span-2 rounded-xl border border-teal-100 bg-teal-50/60 px-3 py-2 text-xs text-teal-900">
                Crew tailgate for <strong>{activeCrew.name}</strong>
                {activeCrew.project ? ` · ${activeCrew.project}` : ''} · {members.length} members
              </div>
            ) : (
              <div className="sm:col-span-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                No active crew — join a crew under <strong>Crews</strong> so members can sign off together.
              </div>
            )}
            <Field label="Zone">
              <Select value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })}>
                {ZONES.map((z) => (
                  <option key={z} value={z}>{z}</option>
                ))}
              </Select>
            </Field>
            <Field label="Attendees">
              <Input
                type="number"
                min={1}
                value={form.attendees}
                onChange={(e) => setForm({ ...form, attendees: Number(e.target.value) })}
              />
            </Field>
            <Field label="Location" className="sm:col-span-2">
              <Select value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}>
                {LOCATIONS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </Select>
            </Field>
            <p className="sm:col-span-2 text-xs text-slate-500">
              Project:{' '}
              <span className="font-semibold text-navy-900">
                {activeCrew?.project || activeProject}
              </span>
            </p>
          </div>
        )}
        {step === 1 && (
          <div className="space-y-3">
            <Field label="Search library topics">
              <Input
                value={topicQuery}
                onChange={(e) => setTopicQuery(e.target.value)}
                placeholder="e.g. Kill Radius, TT-005…"
              />
            </Field>
            <p className="text-xs text-slate-500">
              Selected: <span className="font-semibold text-teal-700">{selectedCodes.length || 'none'}</span>
            </p>
            <div className="max-h-[42vh] space-y-3 overflow-y-auto rounded-xl border border-slate-100 p-2">
              {filteredSections.map((sec) => (
                <div key={sec.number}>
                  <p className="sticky top-0 bg-white/95 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 backdrop-blur">
                    Section {sec.number} — {sec.section}
                  </p>
                  <div className="space-y-1">
                    {sec.topics.map((t) => {
                      const on = selectedCodes.includes(t.code)
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => toggleCode(t.code)}
                          className={cn(
                            'flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition',
                            on ? 'bg-teal-50 ring-1 ring-teal-300' : 'hover:bg-slate-50'
                          )}
                        >
                          <span
                            className={cn(
                              'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold',
                              on ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-500'
                            )}
                          >
                            {on ? '✓' : t.code.replace('TT-', '')}
                          </span>
                          <span>
                            <span className="block text-sm font-semibold text-navy-900">{t.title}</span>
                            <span className="block text-xs text-slate-500 line-clamp-2">{t.summary}</span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-600">Hazards discussed</p>
              <ChipMultiSelect options={HAZARD_CATEGORIES} selected={form.hazards} onToggle={toggleHazard} />
            </div>
            <Field label="STCKY — Life-critical hazard">
              <Input
                value={form.stickyHazard}
                onChange={(e) => setForm({ ...form, stickyHazard: e.target.value })}
                placeholder="What can kill us today?"
              />
            </Field>
            <Field label="STCKY — Critical control">
              <Input
                value={form.stickyControl}
                onChange={(e) => setForm({ ...form, stickyControl: e.target.value })}
                placeholder="What control keeps us outside the kill radius?"
              />
            </Field>

            {members.length > 0 ? (
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-600">
                  Crew member sign-off ({signedIds.length}/{members.length})
                </p>
                <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-slate-100 p-2">
                  {members.map((m) => {
                    const on = signedIds.includes(m.userId)
                    return (
                      <button
                        key={m.userId}
                        type="button"
                        onClick={() => toggleSign(m.userId)}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition',
                          on ? 'bg-teal-50 ring-1 ring-teal-200' : 'hover:bg-slate-50'
                        )}
                      >
                        <span
                          className={cn(
                            'flex h-5 w-5 items-center justify-center rounded-md text-[10px] font-bold',
                            on ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-400'
                          )}
                        >
                          {on ? '✓' : ''}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="font-semibold text-navy-900">{m.name}</span>
                          <span className="block truncate text-xs text-slate-500">{m.email}</span>
                        </span>
                        <span className="text-[10px] font-medium text-slate-400">{m.role}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : (
              <Field label="Crew sign-off (names or count)">
                <Input
                  value={form.crewSignOff}
                  onChange={(e) => setForm({ ...form, crewSignOff: e.target.value })}
                  placeholder="All present / list names"
                />
              </Field>
            )}

            <Field label="Notes">
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </Field>
          </div>
        )}
      </div>
      <div className="flex gap-2 border-t border-slate-100 p-4">
        {step > 0 ? (
          <Button type="button" variant="ghost" onClick={() => setStep((s) => s - 1)}>
            <ChevronLeft className="h-4 w-4" /> Back
          </Button>
        ) : (
          <Button type="button" variant="ghost" onClick={onDone}>Cancel</Button>
        )}
        <div className="flex-1" />
        {step < 2 ? (
          <Button type="button" onClick={() => setStep((s) => s + 1)}>
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button type="button" onClick={submit}>
            <CheckCircle2 className="h-4 w-4" /> Complete & Sync
          </Button>
        )}
      </div>
    </div>
  )
}

/* ───────────────── Focus Inspection Wizard ───────────────── */

function InspectionWizard({ onDone }: { onDone: () => void }) {
  const { addInspection } = useData()
  const { user } = useAuth()
  const [step, setStep] = useState(0)
  const [category, setCategory] = useState<InspectionCategory>('Excavation / Shoring')
  const [form, setForm] = useState({
    location: LOCATIONS[0] as string,
    crew: '',
    priority: 'medium' as 'low' | 'medium' | 'high' | 'critical',
    dueDate: new Date().toISOString().slice(0, 10),
    notes: '',
  })
  const [checklist, setChecklist] = useState<InspectionChecklistItem[]>(() =>
    checklistForCategory('Excavation / Shoring').items.map((i) => ({
      id: i.id,
      text: i.text,
      critical: i.critical,
      response: '' as const,
    }))
  )

  const applyCategory = (cat: InspectionCategory) => {
    setCategory(cat)
    const tmpl = checklistForCategory(cat)
    setChecklist(
      tmpl.items.map((i) => ({
        id: i.id,
        text: i.text,
        critical: i.critical,
        response: '',
      }))
    )
  }

  const setResponse = (id: string, response: InspectionChecklistItem['response']) => {
    setChecklist((prev) => prev.map((c) => (c.id === id ? { ...c, response } : c)))
  }

  const answered = checklist.filter((c) => c.response).length
  const findings = checklist.filter((c) => c.response === 'no' || c.response === 'deficiency').length
  const progress = checklist.length ? Math.round((answered / checklist.length) * 100) : 0

  const submit = (complete: boolean) => {
    const tmpl = checklistForCategory(category)
    addInspection({
      title: tmpl.title + (form.crew ? ` (${form.crew})` : ''),
      category,
      location: form.location,
      crew: form.crew || undefined,
      assignedTo: user?.name || 'Field Inspector',
      status: complete ? 'Complete' : 'In Progress',
      progress: complete ? 100 : Math.max(progress, 10),
      dueDate: form.dueDate,
      startedAt: new Date().toISOString().slice(0, 10),
      completedAt: complete ? new Date().toISOString().slice(0, 10) : undefined,
      findings,
      priority: form.priority,
      notes: form.notes,
      checklist,
    })
    toast.success(complete ? 'Focus inspection completed' : 'Inspection saved in progress')
    onDone()
  }

  return (
    <div className="flex flex-col">
      <StepDots step={step} total={2} />
      <div className="space-y-4 p-4 sm:p-6">
        {step === 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Inspection type" className="sm:col-span-2">
              <Select value={category} onChange={(e) => applyCategory(e.target.value as InspectionCategory)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </Field>
            <Field label="Location" className="sm:col-span-2">
              <Select value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}>
                {LOCATIONS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </Select>
            </Field>
            <Field label="Crew / unit">
              <Input value={form.crew} onChange={(e) => setForm({ ...form, crew: e.target.value })} />
            </Field>
            <Field label="Priority">
              <Select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as typeof form.priority })}
              >
                {['low', 'medium', 'high', 'critical'].map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </Select>
            </Field>
            <Field label="Due date" className="sm:col-span-2">
              <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </Field>
          </div>
        )}
        {step === 1 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                {answered}/{checklist.length} answered · {findings} finding(s)
              </span>
              <span className="font-semibold text-teal-700">{progress}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full bg-teal-600 transition-all" style={{ width: `${progress}%` }} />
            </div>
            <div className="max-h-[48vh] space-y-3 overflow-y-auto pr-1">
              {checklist.map((item, idx) => (
                <div
                  key={item.id}
                  className={cn(
                    'rounded-xl border p-3',
                    item.critical ? 'border-orange-200 bg-orange-50/40' : 'border-slate-100 bg-white'
                  )}
                >
                  <p className="text-sm font-medium text-navy-900">
                    <span className="mr-1.5 text-xs text-slate-400">{idx + 1}.</span>
                    {item.text}
                    {item.critical && (
                      <span className="ml-2 rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-orange-700">
                        Critical
                      </span>
                    )}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {RESPONSE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setResponse(item.id, opt.value)}
                        className={cn(
                          'min-h-10 min-w-[3.25rem] flex-1 rounded-lg px-2 py-2 text-xs font-bold ring-1 transition active:scale-95 sm:flex-none',
                          item.response === opt.value
                            ? opt.color
                            : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <Field label="Notes / corrective actions">
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </Field>
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-2 border-t border-slate-100 p-4">
        {step > 0 ? (
          <Button type="button" variant="ghost" onClick={() => setStep((s) => s - 1)}>
            <ChevronLeft className="h-4 w-4" /> Back
          </Button>
        ) : (
          <Button type="button" variant="ghost" onClick={onDone}>Cancel</Button>
        )}
        <div className="flex-1" />
        {step === 0 ? (
          <Button type="button" onClick={() => setStep(1)}>
            Open checklist <ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <>
            <Button type="button" variant="outline" onClick={() => submit(false)}>
              Save progress
            </Button>
            <Button type="button" onClick={() => submit(true)}>
              <CheckCircle2 className="h-4 w-4" /> Complete
            </Button>
          </>
        )}
      </div>
    </div>
  )
}

/* ───────────────── Incident Investigation Wizard ───────────────── */

function IncidentWizard({ onDone }: { onDone: () => void }) {
  const { addIncident } = useData()
  const { user } = useAuth()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    time: new Date().toTimeString().slice(0, 5),
    location: LOCATIONS[0] as string,
    type: 'Near Miss' as IncidentType,
    severity: 3,
    description: '',
    rootCause: '',
    immediateActions: '',
    correctiveActions: '',
    reportedBy: user?.name || '',
    injuredParty: '',
    openActions: 1,
  })

  const submit = () => {
    if (!form.description.trim()) {
      toast.error('Description is required')
      setStep(1)
      return
    }
    addIncident({
      ...form,
      status: form.rootCause ? 'Under Investigation' : 'Open',
      source: 'form',
    })
    toast.success('Incident / investigation logged')
    onDone()
  }

  return (
    <div className="flex flex-col">
      <StepDots step={step} total={3} />
      <div className="space-y-4 p-4 sm:p-6">
        {step === 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Date">
              <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </Field>
            <Field label="Time">
              <Input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
            </Field>
            <Field label="Event type" className="sm:col-span-2">
              <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as IncidentType })}>
                {INCIDENT_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </Select>
            </Field>
            <Field label="Location" className="sm:col-span-2">
              <Select value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}>
                {LOCATIONS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </Select>
            </Field>
            <Field label="Severity (1–5)">
              <Select value={form.severity} onChange={(e) => setForm({ ...form, severity: Number(e.target.value) })}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </Select>
            </Field>
            <Field label="Reported by">
              <Input value={form.reportedBy} onChange={(e) => setForm({ ...form, reportedBy: e.target.value })} />
            </Field>
          </div>
        )}
        {step === 1 && (
          <div className="space-y-4">
            <Field label="What happened?">
              <Textarea
                required
                className="min-h-[120px]"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Sequence of events, people involved, equipment…"
              />
            </Field>
            <Field label="Injured / affected party (if any)">
              <Input
                value={form.injuredParty}
                onChange={(e) => setForm({ ...form, injuredParty: e.target.value })}
                placeholder="N/A if none"
              />
            </Field>
            <Field label="Immediate actions taken">
              <Textarea
                value={form.immediateActions}
                onChange={(e) => setForm({ ...form, immediateActions: e.target.value })}
                placeholder="Scene secured, first aid, stop work…"
              />
            </Field>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-4">
            <Field label="Root cause / investigation findings">
              <Textarea
                className="min-h-[100px]"
                value={form.rootCause}
                onChange={(e) => setForm({ ...form, rootCause: e.target.value })}
                placeholder="5-why, contributing factors, system gaps…"
              />
            </Field>
            <Field label="Corrective / preventive actions">
              <Textarea
                value={form.correctiveActions}
                onChange={(e) => setForm({ ...form, correctiveActions: e.target.value })}
                placeholder="Actions, owners, due dates…"
              />
            </Field>
            <Field label="Open actions count">
              <Input
                type="number"
                min={0}
                value={form.openActions}
                onChange={(e) => setForm({ ...form, openActions: Number(e.target.value) })}
              />
            </Field>
          </div>
        )}
      </div>
      <div className="flex gap-2 border-t border-slate-100 p-4">
        {step > 0 ? (
          <Button type="button" variant="ghost" onClick={() => setStep((s) => s - 1)}>
            <ChevronLeft className="h-4 w-4" /> Back
          </Button>
        ) : (
          <Button type="button" variant="ghost" onClick={onDone}>Cancel</Button>
        )}
        <div className="flex-1" />
        {step < 2 ? (
          <Button type="button" onClick={() => setStep((s) => s + 1)}>
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button type="button" onClick={submit}>
            <CheckCircle2 className="h-4 w-4" /> Submit report
          </Button>
        )}
      </div>
    </div>
  )
}

/* ───────────────── Host Modal ───────────────── */

const WIZARD_META: Record<
  FormWizardKind,
  { title: string; description: string; icon: typeof HardHat }
> = {
  flha: {
    title: 'Field Level Hazard Assessment',
    description: 'Mobile-friendly FLHA — select hazards, rate risk, record controls',
    icon: HardHat,
  },
  tailgate: {
    title: 'Daily Tailgate / FLHA Briefing',
    description: 'Pick library topics, STCKY hazard/control, crew sign-off',
    icon: MapPin,
  },
  inspection: {
    title: 'Focus HSE Inspection',
    description: 'Discipline checklist with Yes / No / N/A / Deficiency',
    icon: ClipboardCheck,
  },
  incident: {
    title: 'Incident Investigation',
    description: 'Event report through root cause and corrective actions',
    icon: FileWarning,
  },
}

export function FormWizardModal({
  kind,
  open,
  onClose,
}: {
  kind: FormWizardKind | null
  open: boolean
  onClose: () => void
}) {
  if (!kind) return null
  const meta = WIZARD_META[kind]
  return (
    <Modal open={open} onClose={onClose} title={meta.title} description={meta.description} size="xl">
      {kind === 'flha' && <FLHAWizard onDone={onClose} />}
      {kind === 'tailgate' && <TailgateWizard onDone={onClose} />}
      {kind === 'inspection' && <InspectionWizard onDone={onClose} />}
      {kind === 'incident' && <IncidentWizard onDone={onClose} />}
    </Modal>
  )
}
