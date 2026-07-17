import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Download, FileSpreadsheet, Lightbulb } from 'lucide-react'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Select, Field } from '@/components/ui/Input'
import { CalendarHeatmap, LocationHeatBars, RiskHeatmap } from '@/components/charts/RiskHeatmap'
import { useData } from '@/context/DataContext'
import { useAuth } from '@/context/AuthContext'
import { LOCATIONS, HAZARD_CATEGORIES } from '@/data/constants'
import { downloadCSV } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'

const PIE_COLORS = ['#00A89A', '#F97316', '#0A1F5C', '#2E4A8C', '#22C55E', '#00B4A6', '#122A6B', '#2DD4C4']

export function AnalyticsPage() {
  const { flhas, incidents, insights } = useData()
  const { user } = useAuth()
  const [range, setRange] = useState('90')
  const [location, setLocation] = useState('all')
  const [hazard, setHazard] = useState('all')

  const gated = user?.plan === 'starter' && (flhas.length > 25 || incidents.length > 10)

  const filtered = useMemo(() => {
    const days = Number(range)
    const cutoff = Date.now() - days * 86400000
    let f = flhas.filter((x) => new Date(x.date).getTime() >= cutoff)
    let i = incidents.filter((x) => new Date(x.date).getTime() >= cutoff)
    if (location !== 'all') {
      f = f.filter((x) => x.location === location)
      i = i.filter((x) => x.location === location)
    }
    if (hazard !== 'all') {
      f = f.filter((x) => x.hazards.includes(hazard as (typeof HAZARD_CATEGORIES)[number]))
    }
    return { f, i }
  }, [flhas, incidents, range, location, hazard])

  const timeSeries = useMemo(() => {
    const map = new Map<string, { date: string; flhas: number; incidents: number }>()
    const days = Number(range)
    for (let d = days - 1; d >= 0; d--) {
      const dt = new Date()
      dt.setDate(dt.getDate() - d)
      const key = dt.toISOString().slice(0, 10)
      map.set(key, { date: key.slice(5), flhas: 0, incidents: 0 })
    }
    filtered.f.forEach((x) => {
      const key = x.date.slice(0, 10)
      if (map.has(key)) map.get(key)!.flhas += 1
    })
    filtered.i.forEach((x) => {
      const key = x.date.slice(0, 10)
      if (map.has(key)) map.get(key)!.incidents += 1
    })
    return Array.from(map.values())
  }, [filtered, range])

  const byLocation = useMemo(() => {
    const map: Record<string, number> = {}
    filtered.f.forEach((x) => {
      const k = String(x.location).split('—')[0].trim()
      map[k] = (map[k] || 0) + 1
    })
    return Object.entries(map)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)
  }, [filtered.f])

  const byHazard = useMemo(() => {
    const map: Record<string, number> = {}
    filtered.f.forEach((x) => {
      x.hazards.forEach((h) => {
        map[h] = (map[h] || 0) + 1
      })
    })
    return Object.entries(map)
      .map(([name, value]) => ({ name: name.length > 18 ? name.slice(0, 16) + '…' : name, full: name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8)
  }, [filtered.f])

  const byIncidentType = useMemo(() => {
    const map: Record<string, number> = {}
    filtered.i.forEach((x) => {
      map[x.type] = (map[x.type] || 0) + 1
    })
    return Object.entries(map)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
  }, [filtered.i])

  const exportCSV = () => {
    downloadCSV(
      'drs_flha_export.csv',
      filtered.f.map((f) => ({
        date: f.date,
        location: f.location,
        task: f.task,
        hazards: f.hazards.join('; '),
        likelihood: f.likelihood,
        severity: f.severity,
        risk: f.likelihood * f.severity,
        shift: f.shift,
      }))
    )
    downloadCSV(
      'drs_incidents_export.csv',
      filtered.i.map((inc) => ({
        date: inc.date,
        type: inc.type,
        location: inc.location,
        severity: inc.severity,
        status: inc.status,
        description: inc.description,
      }))
    )
    toast.success('CSV exports downloaded')
  }

  const exportPDF = () => {
    // PRODUCTION: Server-side report generation with branded templates
    const doc = new jsPDF()
    doc.setFontSize(16)
    doc.text('Dynamic Risk Safety — Analytics Report', 14, 18)
    doc.setFontSize(10)
    doc.setTextColor(100)
    doc.text(`Generated ${new Date().toLocaleString()} · Range ${range}d · ${user?.company || ''}`, 14, 26)
    doc.setTextColor(0)
    doc.text(`FLHAs: ${filtered.f.length}  |  Incidents: ${filtered.i.length}`, 14, 34)

    autoTable(doc, {
      startY: 40,
      head: [['Date', 'Task', 'Location', 'Risk']],
      body: filtered.f.slice(0, 20).map((f) => [
        f.date,
        f.task.slice(0, 28),
        String(f.location).split('—')[0].trim().slice(0, 20),
        String(f.likelihood * f.severity),
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [10, 31, 92] },
    })

    const y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable?.finalY || 100
    doc.text('Key insights', 14, y + 12)
    insights.slice(0, 4).forEach((ins, idx) => {
      doc.setFontSize(9)
      doc.text(`${idx + 1}. ${ins.title}`, 14, y + 20 + idx * 8)
    })

    doc.save('DRS_Analytics_Report.pdf')
    toast.success('PDF report generated')
  }

  return (
    <div className="space-y-6">
      {gated && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Starter plan limits apply. Upgrade to Professional for unlimited analytics depth.
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-end">
          <Field label="Date range" className="sm:w-40">
            <Select value={range} onChange={(e) => setRange(e.target.value)}>
              <option value="14">Last 14 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
              <option value="180">Last 180 days</option>
            </Select>
          </Field>
          <Field label="Location" className="sm:flex-1">
            <Select value={location} onChange={(e) => setLocation(e.target.value)}>
              <option value="all">All locations</option>
              {LOCATIONS.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </Select>
          </Field>
          <Field label="Hazard" className="sm:flex-1">
            <Select value={hazard} onChange={(e) => setHazard(e.target.value)}>
              <option value="all">All hazards</option>
              {HAZARD_CATEGORIES.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </Select>
          </Field>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={exportCSV}>
              <FileSpreadsheet className="h-4 w-4" /> CSV
            </Button>
            <Button variant="secondary" size="sm" onClick={exportPDF}>
              <Download className="h-4 w-4" /> PDF
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-2 sm:grid-cols-3">
        {[
          { label: 'FLHAs in range', value: filtered.f.length },
          { label: 'Incidents in range', value: filtered.i.length },
          {
            label: 'Avg inherent risk',
            value:
              filtered.f.length === 0
                ? '—'
                : (
                    filtered.f.reduce((s, f) => s + f.likelihood * f.severity, 0) / filtered.f.length
                  ).toFixed(1),
          },
        ].map((k) => (
          <Card key={k.label}>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-slate-500">{k.label}</p>
              <p className="mt-1 text-2xl font-bold text-navy-900">{k.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Line chart */}
      <Card>
        <CardHeader title="FLHAs vs Incidents over time" description="Live filter-aware trend" />
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={timeSeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }} />
              <Legend />
              <Line type="monotone" dataKey="flhas" name="FLHAs" stroke="#00A89A" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="incidents" name="Incidents" stroke="#F97316" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="FLHAs by location" />
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byLocation} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="count" name="FLHAs" fill="#00A89A" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="Hazard distribution" />
          <CardContent className="h-72">
            {byHazard.length === 0 ? (
              <p className="flex h-full items-center justify-center text-sm text-slate-500">No hazard data</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={byHazard} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={2}>
                    {byHazard.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="Incidents by type" />
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byIncidentType}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={60} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="count" name="Count" fill="#F97316" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <LocationHeatBars flhas={filtered.f} />
          </CardContent>
        </Card>
      </div>

      {/* Heatmaps */}
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardContent className="p-5">
            <RiskHeatmap flhas={filtered.f} />
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardContent className="p-5">
            <CalendarHeatmap flhas={filtered.f} incidents={filtered.i} days={42} />
          </CardContent>
        </Card>
      </div>

      {/* Insights panel */}
      <Card>
        <CardHeader
          title="Trend Analysis & Safety Insights"
          description="Rule-based observations from compiled FLHA and incident data"
          action={<Lightbulb className="h-5 w-5 text-amber-500" />}
        />
        <CardContent className="grid gap-3 md:grid-cols-2">
          {insights.map((ins) => (
            <div
              key={ins.id}
              className={cn(
                'rounded-xl border p-4',
                ins.type === 'critical' && 'border-red-200 bg-red-50/60',
                ins.type === 'warning' && 'border-orange-200 bg-orange-50/50',
                ins.type === 'success' && 'border-emerald-200 bg-emerald-50/50',
                ins.type === 'info' && 'border-slate-200 bg-slate-50'
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-semibold text-navy-900">{ins.title}</h4>
                {ins.metric && (
                  <span className="shrink-0 rounded-lg bg-white/80 px-2 py-0.5 text-xs font-bold text-navy-800 ring-1 ring-black/5">
                    {ins.metric}
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-sm text-slate-600">{ins.description}</p>
              <p className="mt-2 text-xs font-medium text-teal-700">→ {ins.recommendation}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
