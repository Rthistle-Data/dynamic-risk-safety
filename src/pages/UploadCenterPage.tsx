import { useCallback, useState } from 'react'
import { BookOpen, FileSpreadsheet, FileText, Image, Loader2, Sparkles, Upload, X } from 'lucide-react'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Input'
import { StatusBadge } from '@/components/ui/Badge'
import { FormWizardModal } from '@/components/forms/FormWizards'
import { useData } from '@/context/DataContext'
import { useAuth } from '@/context/AuthContext'
import { HAZARD_CATEGORIES, LOCATIONS, INCIDENT_TYPES, TASKS } from '@/data/constants'
import type {
  FormWizardKind,
  HazardCategory,
  IncidentType,
  LibraryDocCategory,
  Location,
  UploadCategory,
} from '@/types'
import { formatDate } from '@/lib/utils'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

type Tab = 'flha' | 'incident' | 'manual' | 'tailgate'

const emptyFLHA = {
  date: new Date().toISOString().slice(0, 10),
  location: LOCATIONS[0] as string,
  task: TASKS[0],
  crew: '',
  supervisor: '',
  hazards: [] as HazardCategory[],
  likelihood: 3,
  severity: 3,
  residualLikelihood: 2,
  residualSeverity: 2,
  controls: '',
  ppe: 'Hard hat, hi-vis, steel toe, eye protection, gloves',
  shift: 'Day' as 'Day' | 'Evening' | 'Night',
  weather: '',
  notes: '',
}

const emptyIncident = {
  date: new Date().toISOString().slice(0, 10),
  time: '09:00',
  location: LOCATIONS[0] as string,
  type: 'Near Miss' as IncidentType,
  severity: 3,
  description: '',
  rootCause: '',
  immediateActions: '',
  correctiveActions: '',
  status: 'Open' as const,
  reportedBy: '',
  injuredParty: '',
  openActions: 1,
}

function fileSizeLabel(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

async function readAsDataUrl(file: File): Promise<string | undefined> {
  if (file.size > 1.5 * 1024 * 1024) return undefined
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => resolve(undefined)
    reader.readAsDataURL(file)
  })
}

export function UploadCenterPage() {
  const { addFLHA, addIncident, addUpload, addDocument, loadSampleData, uploads } = useData()
  const { user, activeCrew } = useAuth()
  const [tab, setTab] = useState<Tab>('flha')
  const [flha, setFLHA] = useState(emptyFLHA)
  const [incident, setIncident] = useState(emptyIncident)
  const [dragOver, setDragOver] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [files, setFiles] = useState<File[]>([])
  const [wizard, setWizard] = useState<FormWizardKind | null>(null)

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const list = Array.from(e.dataTransfer.files).filter((f) =>
      /\.(pdf|png|jpe?g|csv|xlsx?|docx?)$/i.test(f.name)
    )
    if (list.length) setFiles((prev) => [...prev, ...list])
    else toast.error('Supported: PDF, images, CSV, XLSX, DOC/DOCX')
  }, [])

  const processFiles = async () => {
    if (!files.length) {
      toast.message('Add files or use the structured form below')
      return
    }
    setProcessing(true)
    // PRODUCTION: Send files to AI document parsing service + S3 / Supabase Storage
    await new Promise((r) => setTimeout(r, 1000))

    let created = 0
    for (const file of files) {
      if (tab === 'flha') {
        const hazard = HAZARD_CATEGORIES[Math.floor(Math.random() * 8)]
        const L = 2 + Math.floor(Math.random() * 3)
        const S = 2 + Math.floor(Math.random() * 3)
        addFLHA({
          date: new Date().toISOString().slice(0, 10),
          location: LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)],
          task: TASKS[Math.floor(Math.random() * TASKS.length)],
          crew: 'Extracted Crew',
          supervisor: 'Field Supervisor',
          hazards: [hazard],
          likelihood: L,
          severity: S,
          residualLikelihood: Math.max(1, L - 1),
          residualSeverity: Math.max(1, S - 1),
          controls: 'Controls extracted from uploaded document (simulated AI)',
          ppe: 'Standard site PPE',
          shift: 'Day',
          weather: 'As documented',
          notes: `AI extraction from ${file.name}`,
          source: 'upload',
          fileName: file.name,
        })
        created++
        addUpload({
          fileName: file.name,
          fileType: file.name.split('.').pop()?.toUpperCase() || 'FILE',
          category: 'FLHA',
          status: 'completed',
          recordsCreated: 1,
          size: fileSizeLabel(file.size),
        })
      } else if (tab === 'incident') {
        addIncident({
          date: new Date().toISOString().slice(0, 10),
          time: '12:00',
          location: LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)],
          type: INCIDENT_TYPES[Math.floor(Math.random() * 4)],
          severity: 2 + Math.floor(Math.random() * 3),
          description: `Simulated extraction from ${file.name}`,
          rootCause: 'Pending full investigation',
          immediateActions: 'Scene secured; report logged',
          correctiveActions: 'To be assigned',
          status: 'Open',
          reportedBy: 'Upload extraction',
          openActions: 1,
          source: 'upload',
          fileName: file.name,
        })
        created++
        addUpload({
          fileName: file.name,
          fileType: file.name.split('.').pop()?.toUpperCase() || 'FILE',
          category: 'Incident',
          status: 'completed',
          recordsCreated: 1,
          size: fileSizeLabel(file.size),
        })
      } else {
        // Manual / work procedure / tailgate document library ingest
        const libCat: LibraryDocCategory =
          tab === 'tailgate'
            ? 'Tailgate Topic'
            : file.name.toLowerCase().includes('procedure')
              ? 'Work Procedure'
              : 'Safety Manual'
        const dataUrl = await readAsDataUrl(file)
        const objectUrl = URL.createObjectURL(file)
        addDocument({
          title: file.name.replace(/\.[^.]+$/, '').replace(/[_-]/g, ' '),
          fileName: file.name,
          category: libCat,
          description: `Uploaded via Upload Center by ${user?.name || 'user'}`,
          href: dataUrl || objectUrl,
          dataUrl,
          size: fileSizeLabel(file.size),
          uploadedBy: user?.name,
          source: 'upload',
        })
        const upCat: UploadCategory =
          tab === 'tailgate' ? 'Tailgate' : libCat === 'Work Procedure' ? 'Work Procedure' : 'Manual'
        addUpload({
          fileName: file.name,
          fileType: file.name.split('.').pop()?.toUpperCase() || 'FILE',
          category: upCat,
          status: 'completed',
          recordsCreated: 1,
          size: fileSizeLabel(file.size),
        })
        created++
      }
    }
    setProcessing(false)
    setFiles([])
    toast.success(
      tab === 'manual' || tab === 'tailgate'
        ? `Added ${created} document(s) to the library`
        : `Processed ${created} record(s) into the central store`
    )
  }

  const submitFLHA = (e: React.FormEvent) => {
    e.preventDefault()
    if (!flha.hazards.length) {
      toast.error('Select at least one hazard')
      return
    }
    addFLHA({
      ...flha,
      source: 'form',
      userId: user?.id,
      userName: user?.name,
      userEmail: user?.email,
      crewId: activeCrew?.id,
      crewName: activeCrew?.name,
      crew: flha.crew || activeCrew?.name || flha.crew,
    })
    toast.success('FLHA added to database')
    setFLHA({ ...emptyFLHA, date: new Date().toISOString().slice(0, 10) })
  }

  const submitIncident = (e: React.FormEvent) => {
    e.preventDefault()
    if (!incident.description.trim()) {
      toast.error('Description is required')
      return
    }
    addIncident({ ...incident, source: 'form' })
    toast.success('Incident report added to database')
    setIncident({ ...emptyIncident, date: new Date().toISOString().slice(0, 10) })
  }

  const toggleHazard = (h: HazardCategory) => {
    setFLHA((prev) => ({
      ...prev,
      hazards: prev.hazards.includes(h) ? prev.hazards.filter((x) => x !== h) : [...prev.hazards, h],
    }))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-navy-900">Upload Center</h2>
          <p className="text-sm text-slate-500">
            Ingest FLHAs, incidents, safety manuals, work procedures, and tailgate documents.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setWizard('flha')}>
            Fill FLHA
          </Button>
          <Button variant="outline" onClick={() => setWizard('incident')}>
            Fill incident
          </Button>
          <Button variant="orange" onClick={loadSampleData}>
            <Sparkles className="h-4 w-4" /> Load Sample Dataset
          </Button>
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
        {(
          [
            { id: 'flha' as Tab, label: 'FLHA' },
            { id: 'incident' as Tab, label: 'Incident' },
            { id: 'manual' as Tab, label: 'Manuals / Procedures' },
            { id: 'tailgate' as Tab, label: 'Tailgate Docs' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              'shrink-0 flex-1 rounded-lg px-3 py-2.5 text-xs font-semibold transition sm:text-sm',
              tab === t.id ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-500 hover:text-navy-800'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Dropzone */}
      <Card>
        <CardContent className="p-6">
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            className={cn(
              'flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 px-6 py-12 text-center transition',
              dragOver && 'dropzone-active'
            )}
          >
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-teal-600 shadow-sm ring-1 ring-slate-200">
              <Upload className="h-6 w-6" />
            </div>
            <p className="font-semibold text-navy-900">
              Drop{' '}
              {tab === 'flha'
                ? 'FLHA'
                : tab === 'incident'
                  ? 'incident'
                  : tab === 'tailgate'
                    ? 'tailgate topic'
                    : 'safety manual / work procedure'}{' '}
              files here
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {tab === 'manual' || tab === 'tailgate'
                ? 'PDF, DOC, DOCX · added to Document Library (use folder picker for bulk tailgates)'
                : 'PDF, PNG, JPG, CSV, XLSX · simulated AI extraction'}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <label>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.png,.jpg,.jpeg,.csv,.xlsx,.xls,.doc,.docx"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files) setFiles((prev) => [...prev, ...Array.from(e.target.files!)])
                  }}
                />
                <span className="inline-flex cursor-pointer items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-navy-900 shadow-sm hover:bg-slate-50">
                  Browse files
                </span>
              </label>
              {(tab === 'tailgate' || tab === 'manual') && (
                <label>
                  <input
                    type="file"
                    multiple
                    // @ts-expect-error webkitdirectory non-standard
                    webkitdirectory=""
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) setFiles((prev) => [...prev, ...Array.from(e.target.files!)])
                    }}
                  />
                  <span className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-800 shadow-sm hover:bg-teal-100">
                    <BookOpen className="h-4 w-4" /> Upload folder
                  </span>
                </label>
              )}
            </div>
          </div>

          {files.length > 0 && (
            <div className="mt-4 space-y-2">
              {files.map((f, i) => (
                <div key={`${f.name}-${i}`} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2">
                  {f.name.match(/pdf/i) ? (
                    <FileText className="h-4 w-4 text-red-500" />
                  ) : f.name.match(/xlsx?|csv/i) ? (
                    <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Image className="h-4 w-4 text-blue-500" />
                  )}
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-navy-900">{f.name}</span>
                  <span className="text-xs text-slate-400">{Math.round(f.size / 1024)} KB</span>
                  <button type="button" onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))} className="text-slate-400 hover:text-red-500">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <Button onClick={processFiles} disabled={processing} className="w-full sm:w-auto">
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Processing with AI…
                  </>
                ) : (
                  'Process Upload'
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Structured form — FLHA / Incident only */}
      {(tab === 'flha' || tab === 'incident') && (
      <Card>
        <CardHeader
          title={tab === 'flha' ? 'Structured FLHA entry' : 'Structured incident investigation'}
          description="Primary entry method or fallback when uploads need manual correction — also available as mobile wizard"
        />
        <CardContent>
          {tab === 'flha' ? (
            <form onSubmit={submitFLHA} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Date">
                <Input type="date" required value={flha.date} onChange={(e) => setFLHA({ ...flha, date: e.target.value })} />
              </Field>
              <Field label="Location">
                <Select value={flha.location} onChange={(e) => setFLHA({ ...flha, location: e.target.value as Location })}>
                  {LOCATIONS.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Task">
                <Select value={flha.task} onChange={(e) => setFLHA({ ...flha, task: e.target.value })}>
                  {TASKS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Crew">
                <Input value={flha.crew} onChange={(e) => setFLHA({ ...flha, crew: e.target.value })} placeholder="Crew name" />
              </Field>
              <Field label="Supervisor">
                <Input value={flha.supervisor} onChange={(e) => setFLHA({ ...flha, supervisor: e.target.value })} />
              </Field>
              <Field label="Shift">
                <Select value={flha.shift} onChange={(e) => setFLHA({ ...flha, shift: e.target.value as 'Day' | 'Evening' | 'Night' })}>
                  <option value="Day">Day</option>
                  <option value="Evening">Evening</option>
                  <option value="Night">Night</option>
                </Select>
              </Field>
              <Field label="Likelihood (1–5)">
                <Select value={flha.likelihood} onChange={(e) => setFLHA({ ...flha, likelihood: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Severity (1–5)">
                <Select value={flha.severity} onChange={(e) => setFLHA({ ...flha, severity: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Weather">
                <Input value={flha.weather} onChange={(e) => setFLHA({ ...flha, weather: e.target.value })} placeholder="e.g. Clear, 12°C" />
              </Field>
              <div className="sm:col-span-2 lg:col-span-3">
                <p className="mb-2 text-xs font-semibold text-slate-600">Hazards (multi-select)</p>
                <div className="flex flex-wrap gap-2">
                  {HAZARD_CATEGORIES.map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => toggleHazard(h)}
                      className={cn(
                        'rounded-full px-3 py-1 text-xs font-semibold ring-1 transition',
                        flha.hazards.includes(h)
                          ? 'bg-teal-600 text-white ring-teal-600'
                          : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'
                      )}
                    >
                      {h}
                    </button>
                  ))}
                </div>
              </div>
              <Field label="Controls" className="sm:col-span-2 lg:col-span-3">
                <Textarea value={flha.controls} onChange={(e) => setFLHA({ ...flha, controls: e.target.value })} placeholder="Hierarchy of controls applied…" />
              </Field>
              <Field label="PPE" className="sm:col-span-2">
                <Input value={flha.ppe} onChange={(e) => setFLHA({ ...flha, ppe: e.target.value })} />
              </Field>
              <Field label="Notes">
                <Input value={flha.notes} onChange={(e) => setFLHA({ ...flha, notes: e.target.value })} />
              </Field>
              <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap gap-2">
                <Button type="submit">Add to Database</Button>
                <Button type="button" variant="outline" onClick={() => setWizard('flha')}>
                  Open step-by-step wizard
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={submitIncident} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Date">
                <Input type="date" required value={incident.date} onChange={(e) => setIncident({ ...incident, date: e.target.value })} />
              </Field>
              <Field label="Time">
                <Input type="time" value={incident.time} onChange={(e) => setIncident({ ...incident, time: e.target.value })} />
              </Field>
              <Field label="Type">
                <Select value={incident.type} onChange={(e) => setIncident({ ...incident, type: e.target.value as IncidentType })}>
                  {INCIDENT_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Location">
                <Select value={incident.location} onChange={(e) => setIncident({ ...incident, location: e.target.value })}>
                  {LOCATIONS.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Severity (1–5)">
                <Select value={incident.severity} onChange={(e) => setIncident({ ...incident, severity: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Reported by">
                <Input value={incident.reportedBy} onChange={(e) => setIncident({ ...incident, reportedBy: e.target.value })} />
              </Field>
              <Field label="Description" className="sm:col-span-2 lg:col-span-3">
                <Textarea required value={incident.description} onChange={(e) => setIncident({ ...incident, description: e.target.value })} />
              </Field>
              <Field label="Root cause" className="sm:col-span-2 lg:col-span-3">
                <Textarea value={incident.rootCause} onChange={(e) => setIncident({ ...incident, rootCause: e.target.value })} />
              </Field>
              <Field label="Immediate actions" className="sm:col-span-2">
                <Textarea value={incident.immediateActions} onChange={(e) => setIncident({ ...incident, immediateActions: e.target.value })} />
              </Field>
              <Field label="Corrective actions">
                <Textarea value={incident.correctiveActions} onChange={(e) => setIncident({ ...incident, correctiveActions: e.target.value })} />
              </Field>
              <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap gap-2">
                <Button type="submit">Add to Database</Button>
                <Button type="button" variant="outline" onClick={() => setWizard('incident')}>
                  Open step-by-step wizard
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
      )}

      {(tab === 'manual' || tab === 'tailgate') && (
        <Card>
          <CardContent className="p-5 text-sm text-slate-600">
            <p className="font-semibold text-navy-900">
              {tab === 'tailgate' ? 'Tailgate document upload' : 'Safety manuals & work procedures'}
            </p>
            <p className="mt-1">
              Files land in the <strong>Document Library</strong> where crews can open them on PC or handheld.
              The full DRS tailgate library (46 topics) with clickable table of contents is already seeded —
              use folder upload to add extra company topics or revised manuals.
            </p>
            <Button className="mt-3" variant="soft" onClick={() => setWizard('tailgate')}>
              Fill digital tailgate form
            </Button>
          </CardContent>
        </Card>
      )}

      {/* File history */}
      <Card>
        <CardHeader title="File history" description="Recent uploads and extractions" />
        <CardContent className="overflow-x-auto p-0">
          {uploads.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">No uploads yet</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-semibold">File</th>
                  <th className="px-5 py-3 font-semibold">Category</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Records</th>
                  <th className="px-5 py-3 font-semibold">Size</th>
                  <th className="px-5 py-3 font-semibold">Uploaded</th>
                </tr>
              </thead>
              <tbody>
                {uploads.map((u) => (
                  <tr key={u.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                    <td className="px-5 py-3 font-medium text-navy-900">{u.fileName}</td>
                    <td className="px-5 py-3 text-slate-600">{u.category}</td>
                    <td className="px-5 py-3"><StatusBadge status={u.status} /></td>
                    <td className="px-5 py-3 tabular-nums">{u.recordsCreated}</td>
                    <td className="px-5 py-3 text-slate-500">{u.size}</td>
                    <td className="px-5 py-3 text-slate-500">{formatDate(u.uploadedAt, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <FormWizardModal kind={wizard} open={!!wizard} onClose={() => setWizard(null)} />
    </div>
  )
}
