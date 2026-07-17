import { FileText, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Card, CardContent } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { useData } from '@/context/DataContext'
import type { AppView } from '@/types'
import { toast } from 'sonner'

/**
 * Field Forms library — Gemini tablet "FIELD FORMS" + dashboard Field Inputs folder
 */
export function FieldFormsPage({ onNavigate }: { onNavigate: (v: AppView) => void }) {
  const { fieldForms } = useData()
  const [q, setQ] = useState('')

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
    if (name.includes('Tailgate') || name.includes('FLHA')) {
      onNavigate('field-safety')
      toast.message('Opening Field Safety Hub for Tailgate / FLHA')
    } else if (name.includes('Inspection') || name.includes('Site Visit')) {
      onNavigate('inspections')
    } else if (name.includes('Incident')) {
      onNavigate('upload')
    } else {
      toast.message(`${name} — form template ready (demo opens structured capture flow)`)
      onNavigate('upload')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-navy-900">Field Forms</h2>
        <p className="text-sm text-slate-500">
          Digital library of FLHAs, inspections, permits, JSAs, and observation cards used in the field.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input className="pl-9" placeholder="Search forms…" value={q} onChange={(e) => setQ(e.target.value)} />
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
    </div>
  )
}
