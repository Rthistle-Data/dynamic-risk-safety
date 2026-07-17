import { motion } from 'framer-motion'
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  ClipboardList,
  ShieldCheck,
  Target,
  TrendingUp,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useData } from '@/context/DataContext'
import { formatDate, riskScore } from '@/lib/utils'
import { RiskHeatmap } from '@/components/charts/RiskHeatmap'
import type { AppView } from '@/types'
import { cn } from '@/lib/utils'

function Trend({ value, invert }: { value: number; invert?: boolean }) {
  const good = invert ? value <= 0 : value >= 0
  const Icon = value >= 0 ? ArrowUpRight : ArrowDownRight
  return (
    <span className={cn('inline-flex items-center text-xs font-semibold', good ? 'text-emerald-600' : 'text-red-500')}>
      <Icon className="h-3.5 w-3.5" />
      {Math.abs(value)}%
    </span>
  )
}

export function OverviewPage({ onNavigate }: { onNavigate: (v: AppView) => void }) {
  const { flhas, incidents, activity, insights, kpis, loadSampleData } = useData()

  const chartData = (() => {
    const map = new Map<string, { date: string; flhas: number; incidents: number }>()
    const days = 14
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = d.toISOString().slice(0, 10)
      map.set(key, { date: key.slice(5), flhas: 0, incidents: 0 })
    }
    flhas.forEach((f) => {
      const key = f.date.slice(0, 10)
      if (map.has(key)) map.get(key)!.flhas += 1
    })
    incidents.forEach((inc) => {
      const key = inc.date.slice(0, 10)
      if (map.has(key)) map.get(key)!.incidents += 1
    })
    return Array.from(map.values())
  })()

  const empty = flhas.length === 0 && incidents.length === 0

  const quickLinks = [
    { label: 'Field Safety Hub', view: 'field-safety' as AppView, desc: 'Tailgates · inspections · field capture' },
    { label: 'Predictive Dashboard', view: 'predictive' as AppView, desc: 'Risk drift · coaching · maturity' },
    { label: 'Analytics & Heatmaps', view: 'analytics' as AppView, desc: 'Trends · 5×5 matrix · insights' },
  ]

  const kpisList = [
    { label: 'Total FLHAs', value: kpis.totalFLHAs, icon: ClipboardList, trend: kpis.flhaTrend, invert: false, color: 'text-teal-600 bg-teal-50' },
    { label: 'Total Incidents', value: kpis.totalIncidents, icon: AlertTriangle, trend: kpis.incidentTrend, invert: true, color: 'text-orange-600 bg-orange-50' },
    { label: 'Avg Risk Score', value: kpis.avgRiskScore, icon: Target, trend: 0, invert: true, color: 'text-navy-700 bg-slate-100' },
    { label: 'Open Actions', value: kpis.openActions, icon: Activity, trend: 0, invert: true, color: 'text-amber-600 bg-amber-50' },
    { label: 'Compliance %', value: `${kpis.complianceRate}%`, icon: ShieldCheck, trend: 3, invert: false, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'High-Risk FLHAs', value: kpis.highRiskFLHAs, icon: TrendingUp, trend: 0, invert: true, color: 'text-red-600 bg-red-50' },
  ]

  return (
    <div className="space-y-6">
      {empty && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50 to-white p-5 sm:flex-row sm:items-center"
        >
          <div>
            <p className="font-semibold text-navy-900">Welcome — your workspace is empty</p>
            <p className="mt-1 text-sm text-slate-600">
              Load a realistic industrial sample dataset to explore heatmaps, trends, and insights instantly.
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={loadSampleData}>Load Sample Dataset</Button>
            <Button variant="outline" onClick={() => onNavigate('upload')}>
              Upload Center
            </Button>
          </div>
        </motion.div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {quickLinks.map((l) => (
          <button
            key={l.view}
            type="button"
            onClick={() => onNavigate(l.view)}
            className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left shadow-sm transition hover:border-teal-300 hover:shadow-md"
          >
            <p className="text-sm font-bold text-navy-900">{l.label}</p>
            <p className="text-xs text-slate-500">{l.desc}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {kpisList.map((k, i) => (
          <motion.div key={k.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
            <Card className="h-full">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className={cn('flex h-9 w-9 items-center justify-center rounded-xl', k.color)}>
                    <k.icon className="h-4 w-4" />
                  </div>
                  {k.trend !== 0 && <Trend value={k.trend} invert={k.invert} />}
                </div>
                <p className="mt-3 text-2xl font-bold tabular-nums text-navy-900">{k.value}</p>
                <p className="text-xs font-medium text-slate-500">{k.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title="FLHAs vs Incidents" description="Last 14 days" />
          <CardContent className="h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="gFlha" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00A89A" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#00A89A" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gInc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F97316" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#F97316" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }}
                />
                <Area type="monotone" dataKey="flhas" name="FLHAs" stroke="#00A89A" fill="url(#gFlha)" strokeWidth={2} />
                <Area type="monotone" dataKey="incidents" name="Incidents" stroke="#F97316" fill="url(#gInc)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Safety Snapshot"
            description="Auto-generated insights"
            action={
              <Button variant="ghost" size="sm" onClick={() => onNavigate('analytics')}>
                View all
              </Button>
            }
          />
          <CardContent className="max-h-72 space-y-3 overflow-y-auto">
            {insights.slice(0, 4).map((ins) => (
              <div
                key={ins.id}
                className={cn(
                  'rounded-xl border px-3 py-2.5 text-sm',
                  ins.type === 'critical' && 'border-red-200 bg-red-50/50',
                  ins.type === 'warning' && 'border-orange-200 bg-orange-50/50',
                  ins.type === 'success' && 'border-emerald-200 bg-emerald-50/50',
                  ins.type === 'info' && 'border-slate-200 bg-slate-50/80'
                )}
              >
                <p className="font-semibold text-navy-900">{ins.title}</p>
                <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">{ins.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardContent className="p-5">
            <RiskHeatmap flhas={flhas} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Recent activity" description="Latest system events" />
          <CardContent className="max-h-80 space-y-0 overflow-y-auto p-0">
            {activity.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-500">No activity yet</p>
            ) : (
              activity.slice(0, 12).map((a) => (
                <div key={a.id} className="flex gap-3 border-b border-slate-50 px-5 py-3 last:border-0">
                  <div
                    className={cn(
                      'mt-0.5 h-2 w-2 shrink-0 rounded-full',
                      a.type === 'incident' ? 'bg-orange-500' : a.type === 'flha' ? 'bg-teal-500' : 'bg-slate-400'
                    )}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-navy-900">{a.message}</p>
                    <p className="text-xs text-slate-500">
                      {formatDate(a.timestamp, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      {a.meta ? ` · ${a.meta}` : ''}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Mini recent high risk */}
      {flhas.some((f) => riskScore(f.likelihood, f.severity) >= 15) && (
        <Card>
          <CardHeader title="High / critical risk FLHAs" description="Inherent score ≥ 15" />
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
                  <th className="pb-2 pr-4 font-semibold">Date</th>
                  <th className="pb-2 pr-4 font-semibold">Task</th>
                  <th className="pb-2 pr-4 font-semibold">Location</th>
                  <th className="pb-2 font-semibold">Score</th>
                </tr>
              </thead>
              <tbody>
                {flhas
                  .filter((f) => riskScore(f.likelihood, f.severity) >= 15)
                  .slice(0, 5)
                  .map((f) => (
                    <tr key={f.id} className="border-b border-slate-50">
                      <td className="py-2.5 pr-4 text-slate-600">{formatDate(f.date)}</td>
                      <td className="py-2.5 pr-4 font-medium text-navy-900">{f.task}</td>
                      <td className="py-2.5 pr-4 text-slate-600">{String(f.location).split('—')[0]}</td>
                      <td className="py-2.5 font-bold text-red-600">{riskScore(f.likelihood, f.severity)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
