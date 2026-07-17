import { useState } from 'react'
import { FileText, Loader2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useData } from '@/context/DataContext'
import { useAuth } from '@/context/AuthContext'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { toast } from 'sonner'
import { riskScore } from '@/lib/utils'

const TEMPLATES = [
  {
    id: 'weekly',
    name: 'Weekly Safety Summary',
    desc: 'FLHA volume, incidents, top hazards, and open actions for leadership standup.',
    pages: '2–3 pages',
  },
  {
    id: 'heatmap',
    name: 'Risk Heatmap Brief',
    desc: 'Likelihood × severity distribution with high-risk task list.',
    pages: '1–2 pages',
  },
  {
    id: 'incident',
    name: 'Incident Investigation Pack',
    desc: 'Open and recent incidents with root cause and corrective action status.',
    pages: '3–5 pages',
  },
  {
    id: 'compliance',
    name: 'Compliance Snapshot',
    desc: 'Residual risk reduction rates, closed vs open incidents, site coverage.',
    pages: '2 pages',
  },
]

export function ReportsPage() {
  const { flhas, incidents, insights, kpis } = useData()
  const { user } = useAuth()
  const [loading, setLoading] = useState<string | null>(null)

  const generate = async (id: string, name: string) => {
    setLoading(id)
    await new Promise((r) => setTimeout(r, 800))

    const doc = new jsPDF()
    doc.setFillColor(10, 31, 92)
    doc.rect(0, 0, 210, 28, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(16)
    doc.text('Dynamic Risk Safety', 14, 14)
    doc.setFontSize(10)
    doc.text(name, 14, 22)
    doc.setTextColor(0, 0, 0)
    doc.setFontSize(10)
    doc.text(`Company: ${user?.company || '—'}`, 14, 38)
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 44)
    doc.text(`Prepared by: ${user?.name || '—'} (${user?.role || ''})`, 14, 50)

    doc.setFontSize(12)
    doc.text('KPI Snapshot', 14, 62)
    autoTable(doc, {
      startY: 66,
      head: [['Metric', 'Value']],
      body: [
        ['Total FLHAs', String(kpis.totalFLHAs)],
        ['Total Incidents', String(kpis.totalIncidents)],
        ['Avg Risk Score', String(kpis.avgRiskScore)],
        ['Open Actions', String(kpis.openActions)],
        ['Compliance %', `${kpis.complianceRate}%`],
        ['High-Risk FLHAs', String(kpis.highRiskFLHAs)],
      ],
      headStyles: { fillColor: [0, 168, 154] },
      styles: { fontSize: 9 },
    })

    let y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10

    if (id === 'incident' || id === 'weekly') {
      doc.text('Incidents', 14, y)
      autoTable(doc, {
        startY: y + 4,
        head: [['Date', 'Type', 'Location', 'Status', 'Sev']],
        body: incidents.slice(0, 15).map((i) => [
          i.date,
          i.type,
          String(i.location).split('—')[0].trim().slice(0, 18),
          i.status,
          String(i.severity),
        ]),
        headStyles: { fillColor: [10, 31, 92] },
        styles: { fontSize: 8 },
      })
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10
    }

    if (id === 'heatmap' || id === 'weekly' || id === 'compliance') {
      if (y > 240) {
        doc.addPage()
        y = 20
      }
      doc.text('High-risk FLHAs (score ≥ 12)', 14, y)
      autoTable(doc, {
        startY: y + 4,
        head: [['Date', 'Task', 'Location', 'L×S', 'Score']],
        body: flhas
          .filter((f) => riskScore(f.likelihood, f.severity) >= 12)
          .slice(0, 12)
          .map((f) => [
            f.date,
            f.task.slice(0, 30),
            String(f.location).split('—')[0].trim().slice(0, 16),
            `${f.likelihood}×${f.severity}`,
            String(riskScore(f.likelihood, f.severity)),
          ]),
        headStyles: { fillColor: [249, 115, 22] },
        styles: { fontSize: 8 },
      })
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10
    }

    if (y > 250) {
      doc.addPage()
      y = 20
    }
    doc.text('Insights', 14, y)
    insights.slice(0, 5).forEach((ins, idx) => {
      doc.setFontSize(9)
      doc.text(`${idx + 1}. ${ins.title}`, 14, y + 8 + idx * 10)
      doc.setFontSize(8)
      doc.setTextColor(80)
      doc.text(ins.recommendation.slice(0, 95), 18, y + 13 + idx * 10)
      doc.setTextColor(0)
    })

    doc.save(`DRS_${id}_report.pdf`)
    setLoading(null)
    toast.success(`${name} generated`)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-navy-900">Reports & Exports</h2>
        <p className="text-sm text-slate-500">
          Pre-built templates pull live data from your compiled FLHA and incident store.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {TEMPLATES.map((t) => (
          <Card key={t.id} className="transition hover:shadow-md">
            <CardContent className="flex h-full flex-col p-5">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-teal-400">
                <FileText className="h-5 w-5" />
              </div>
              <h3 className="font-semibold text-navy-900">{t.name}</h3>
              <p className="mt-1 flex-1 text-sm text-slate-500">{t.desc}</p>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs text-slate-400">{t.pages}</span>
                <Button size="sm" disabled={loading === t.id || flhas.length + incidents.length === 0} onClick={() => generate(t.id, t.name)}>
                  {loading === t.id ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Generating…
                    </>
                  ) : (
                    'Generate PDF'
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {flhas.length + incidents.length === 0 && (
        <p className="text-center text-sm text-slate-500">
          Add data via Upload Center or Load Sample Dataset to enable report generation.
        </p>
      )}
    </div>
  )
}
