import { ClipboardCheck, FileText, FileWarning, HardHat, MapPin, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Card, CardContent } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { FormWizardModal } from '@/components/forms/FormWizards'
import { useData } from '@/context/DataContext'
import type { AppView, FormWizardKind } from '@/types'
import { toast } from 'sonner'

const QUICK_FORMS: {
  kind: FormWizardKind
  name: string
  description: string
  icon: typeof HardHat
  color: string
}[] = [
  {
    kind: 'flha',
    name: 'FLHA',
    description: 'Field level hazard assessment with hazard chips & risk scores',
    icon: HardHat,
    color: 'bg-teal-50 text-teal-700',
  },
  {
    kind: 'tailgate',
    name: 'Tailgate',
    description: 'Daily briefing with library topics, STCKY, and crew sign-off',
    icon: MapPin,
    color: 'bg-navy-900 text-teal-400',
  },
  {
    kind: 'inspection',
    name: 'Focus Inspection',
    description: 'Discipline checklist — Yes / No / N/A / Deficiency',
    icon: ClipboardCheck,
    color: 'bg-amber-50 text-amber-800',
  },
  {
    kind: 'incident',
    name: 'Incident Investigation',
    description: 'Event report through root cause and corrective actions',
    icon: FileWarning,
    color: 'bg-orange-50 text-orange-700',
  },
]

/**
 * Field Forms library — digital fillable forms + form catalog
 */
export function FieldFormsPage({ onNavigate }: { onNavigate: (v: AppView) => void }) {
  const { fieldForms } = useData()
  const [q, setQ] = useState('')
  const [wizard, setWizard] = useState<FormWizardKind | null>(null)

  const filtered = useMemo(() => {
    if (!q) return fieldForms
    const s = q.toLowerCase()
    return fieldForms.filter(
      (f) =>
        f.name.toLowerCase().includes(s) ||
        f.category.toLowerCase().includes(s) ||
        f.description.toLowerCase().includes(s)
    )
  }, [fieldForms, q])

  const byCategory = useMemo(() => {
    const map = new Map<string, typeof fieldForms>()
    filtered.forEach((f) => {
      if (!map.has(f.category)) map.set(f.category, [])
      map.get(f.category)!.push(f)
    })
    return Array.from(map.entries())
  }, [filtered])

  const openForm = (name: string) => {
    const n = name.toLowerCase()
    if (n.includes('tailgate') || (n.includes('flha') && n.includes('daily'))) {
      setWizard('tailgate')
    } else if (n.includes('flha') || n.includes('hazard assessment')) {
      setWizard('flha')
    } else if (n.includes('inspection') || n.includes('site visit')) {
      setWizard('inspection')
    } else if (n.includes('incident') || n.includes('event')) {
      setWizard('incident')
    } else if (n.includes('jsa') || n.includes('observation') || n.includes('permit') || n.includes('checklist')) {
      toast.message(`${name} — opening structured capture. Use Upload Center for paper scans.`)
      onNavigate('upload')
    } else {
      toast.message(`${name} — open Document Library for templates or Upload Center to ingest.`)
      onNavigate('library')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-navy-900">Field Forms</h2>
        <p className="text-sm text-slate-500">
          Fill digital FLHAs, tailgates, focus inspections, and incident investigations on phone or PC.
        </p>
      </div>

      {/* Primary fillable wizards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {QUICK_FORMS.map((f) => {
          const Icon = f.icon
          return (
            <button
              key={f.kind}
              type="button"
              onClick={() => setWizard(f.kind)}
              className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md active:scale-[0.99]"
            >
              <div className={`mb-3 flex h-11 w-11 items-center justify-center rounded-xl ${f.color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <p className="font-bold text-navy-900">{f.name}</p>
              <p className="mt-1 text-xs text-slate-500">{f.description}</p>
              <p className="mt-3 text-xs font-semibold text-teal-700">Tap to fill →</p>
            </button>
          )
        })}
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-navy-900">Need templates or manuals?</p>
            <p className="text-xs text-slate-500">
              Tailgate TOC, work procedures, and safety manuals live in the Document Library.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => onNavigate('library')}>
              Document Library
            </Button>
            <Button size="sm" variant="soft" onClick={() => onNavigate('upload')}>
              Upload Center
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input className="pl-9" placeholder="Search form catalog…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {byCategory.map(([cat, forms]) => (
        <div key={cat}>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">{cat}</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {forms.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => openForm(f.name)}
                className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
              >
                <div className="mb-3 flex items-start justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-teal-400">
                    <FileText className="h-5 w-5" />
                  </div>
                  <Badge variant="outline">{f.uses} uses</Badge>
                </div>
                <p className="font-semibold text-navy-900">{f.name}</p>
                <p className="mt-1 text-sm text-slate-500">{f.description}</p>
                {f.lastUsed && (
                  <p className="mt-2 text-[10px] font-medium text-teal-700">Last used {f.lastUsed}</p>
                )}
              </button>
            ))}
          </div>
        </div>
      ))}

      <FormWizardModal kind={wizard} open={!!wizard} onClose={() => setWizard(null)} />
    </div>
  )
}
