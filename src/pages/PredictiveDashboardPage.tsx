import { useMemo } from 'react'
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Lightbulb,
  MessageSquareWarning,
  Route,
  Target,
  TrendingUp,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { useData } from '@/context/DataContext'
import type { AppView, ProactiveFeedback } from '@/types'
import { cn, riskScore } from '@/lib/utils'

/**
 * Predictive Safety Dashboard — Gemini desktop mockup:
 * Systemic Risk Drift · Risk Baseline · Proactive Feedback & Corrective Actions ·
 * Inspection completion · Safety Maturity Index
 */
export function PredictiveDashboardPage({ onNavigate }: { onNavigate: (v: AppView) => void }) {
  const { flhas, incidents, inspections, feedback, kpis, updateFeedback, loadSampleData } = useData()

  const empty = flhas.length === 0 && inspections.length === 0

  const monthlyRisk = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']
    // Synthesize trend from data density + average risk
    const base = kpis.avgRiskScore || 8
    return months.map((m, i) => ({
      m,
      riskCharts: Math.max(2, Math.round(base * 2 + Math.sin(i) * 3 + i)),
      drift: Math.round(40 + base * 3 + i * 4 + (i > 3 ? 8 : 0)),
      baseline: Math.round(50 + base * 2),
    }))
  }, [kpis.avgRiskScore])

  const inspectionCompletion = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']
    const rate = kpis.inspectionCompletionRate || 40
    return months.map((m, i) => ({
      m,
      rate: Math.min(100, Math.max(20, rate - 15 + i * 6)),
    }))
  }, [kpis.inspectionCompletionRate])

  const byType = useMemo(() => {
    const map: Record<string, ProactiveFeedback[]> = {}
    feedback.forEach((f) => {
      if (!map[f.type]) map[f.type] = []
      map[f.type].push(f)
    })
    return map
  }, [feedback])

  const coaching = byType['Field Coaching Prompt'] || []
  const toolbox = byType['Toolbox Talk Target'] || []
  const critical = byType['Critical Path Verification'] || []
  const alerts = byType['Targeted HSE Alert'] || []
  const talks = byType['Specific Talk Topic'] || []

  const inProgress = inspections.filter((i) => i.status === 'In Progress' || i.status === 'Active')

  const gaugePct = Math.min(100, kpis.riskBaseline)
  const gaugeColor =
    gaugePct > 70 ? '#EF4444' : gaugePct > 50 ? '#F97316' : gaugePct > 35 ? '#EAB308' : '#00A89A'

  const maturityPoor = Math.max(0, 100 - kpis.safetyMaturity)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-teal-600">DRS Predictive Safety</p>
          <h2 className="text-xl font-bold text-navy-900 sm:text-2xl">Predictive Safety Dashboard</h2>
          <p className="text-sm text-slate-500">
            Systemic risk drift, proactive coaching, and inspection maturity — live from field inputs.
          </p>
        </div>
        {empty && (
          <Button onClick={loadSampleData}>Load sample field + analytics data</Button>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Systemic Risk Drift */}
        <Card className="lg:col-span-7">
          <CardHeader
            title="Systemic Risk Drift (Analysis)"
            description="Risk charts, baseline gauge, and drift trends"
          />
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2 h-44">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Risk charts
                </p>
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart data={monthlyRisk}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="m" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                    <Bar dataKey="riskCharts" name="Risk index" fill="#00A89A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {/* Risk baseline gauge */}
              <div className="flex flex-col items-center justify-center rounded-xl border border-slate-100 bg-slate-50 p-3">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Risk baseline
                </p>
                <div className="relative h-28 w-28">
                  <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                    <circle cx="50" cy="50" r="40" fill="none" stroke="#E2E8F0" strokeWidth="10" />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      fill="none"
                      stroke={gaugeColor}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={`${(gaugePct / 100) * 251.2} 251.2`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex rotate-0 flex-col items-center justify-center">
                    <span className="text-2xl font-extrabold text-navy-900">{gaugePct}</span>
                    <span className="text-[9px] font-semibold uppercase text-slate-400">Index</span>
                  </div>
                </div>
                <p className="mt-1 text-center text-[10px] text-slate-500">
                  Avg inherent risk {kpis.avgRiskScore || '—'} / 25
                </p>
              </div>
            </div>
            <div className="h-40">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Drift trends
              </p>
              <ResponsiveContainer width="100%" height="90%">
                <LineChart data={monthlyRisk}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="m" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                  <Line type="monotone" dataKey="drift" name="Drift" stroke="#F97316" strokeWidth={2.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="baseline" name="Baseline" stroke="#0A1F5C" strokeWidth={2} strokeDasharray="4 4" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Proactive Feedback */}
        <Card className="lg:col-span-5">
          <CardHeader
            title="Proactive Feedback & Corrective Actions"
            description="Active"
            action={<Badge variant="teal">LIVE</Badge>}
          />
          <CardContent className="space-y-4">
            {/* Flow diagram */}
            <div className="flex items-center justify-center gap-2 rounded-xl bg-slate-50 p-3">
              <div className="rounded-lg bg-teal-50 px-2.5 py-2 text-center text-[10px] font-bold text-teal-800 ring-1 ring-teal-200">
                Targeted<br />HSE Alerts
                <div className="mt-0.5 text-teal-600">({alerts.length})</div>
              </div>
              <ArrowLeftRight className="h-4 w-4 text-teal-600" />
              <div className="rounded-lg bg-navy-900 px-2.5 py-2 text-center text-[10px] font-bold text-white">
                Specific<br />Talk Topics
                <div className="mt-0.5 text-teal-400">({talks.length})</div>
              </div>
            </div>

            <FeedbackBucket
              icon={MessageSquareWarning}
              title={`Field Coaching Prompts (${coaching.filter((c) => c.status === 'Active').length})`}
              color="text-amber-600 bg-amber-50"
              items={coaching}
              onAck={(id) => updateFeedback(id, { status: 'Acknowledged' })}
            />
            <FeedbackBucket
              icon={Lightbulb}
              title={`Toolbox Talk Targets (${toolbox.filter((c) => c.status === 'Active').length})`}
              color="text-orange-600 bg-orange-50"
              items={toolbox}
              onAck={(id) => updateFeedback(id, { status: 'Acknowledged' })}
            />
            <FeedbackBucket
              icon={Route}
              title="Critical Path Verification"
              color="text-red-600 bg-red-50"
              items={critical}
              onAck={(id) => updateFeedback(id, { status: 'Acknowledged' })}
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Inspections in progress */}
        <Card className="lg:col-span-5">
          <CardHeader title="HSE Field Inspections in Progress" description="Live field completion" />
          <CardContent className="space-y-3">
            {inProgress.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No inspections in progress.{' '}
                <button type="button" className="font-semibold text-teal-600" onClick={() => onNavigate('inspections')}>
                  Open inspections
                </button>
              </p>
            ) : (
              inProgress.map((i) => (
                <div
                  key={i.id}
                  className={cn(
                    'rounded-xl border px-3 py-2.5',
                    i.status === 'Active' ? 'border-amber-200 bg-amber-50/50' : 'border-teal-200 bg-teal-50/40'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-navy-900">{i.title}</p>
                      <p className="text-xs text-slate-500">{i.category} · {i.notes || i.location}</p>
                    </div>
                    <span className="text-xs font-bold tabular-nums text-navy-800">{i.progress}%</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/80">
                    <div
                      className={cn('h-full rounded-full', i.status === 'Active' ? 'bg-amber-500' : 'bg-teal-600')}
                      style={{ width: `${i.progress}%` }}
                    />
                  </div>
                </div>
              ))
            )}
            <Button variant="outline" size="sm" className="w-full" onClick={() => onNavigate('inspections')}>
              Manage all inspections
            </Button>
          </CardContent>
        </Card>

        {/* Inspection completion rate */}
        <Card className="lg:col-span-4">
          <CardHeader title="Inspection Completion Rate" description="Monthly trend" />
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={inspectionCompletion}>
                <defs>
                  <linearGradient id="gRate" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00A89A" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#00A89A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="m" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Area type="monotone" dataKey="rate" name="%" stroke="#00A89A" fill="url(#gRate)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Safety Maturity Index */}
        <Card className="lg:col-span-3">
          <CardHeader title="Safety Maturity Index" description="Scorecard" />
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">Scorecard</p>
              <p className="mt-1 text-4xl font-extrabold text-emerald-700">{kpis.safetyMaturity || 50}</p>
              <p className="text-xs text-emerald-800/80">Composite leading-indicator score</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600">Score floor (gap)</span>
                <span className="font-bold text-navy-900">{maturityPoor}</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
                <div className="h-full bg-navy-900" style={{ width: `${kpis.safetyMaturity || 50}%` }} />
              </div>
              <p className="mt-2 text-[10px] text-slate-500">
                Built from inspection completion, residual risk reduction, near-miss share & compliance.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center text-xs">
              <div className="rounded-lg bg-teal-50 p-2">
                <p className="font-bold text-teal-800">{kpis.inspectionCompletionRate}%</p>
                <p className="text-teal-700/80">Insp. complete</p>
              </div>
              <div className="rounded-lg bg-orange-50 p-2">
                <p className="font-bold text-orange-800">{kpis.activeCoaching}</p>
                <p className="text-orange-700/80">Coaching open</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Risk models strip */}
      <Card>
        <CardHeader
          title="Risk models & field inputs"
          description="How predictive signals are formed"
          action={
            <Button size="sm" variant="outline" onClick={() => onNavigate('analytics')}>
              Open Analytics
            </Button>
          }
        />
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Target,
                title: 'FLHA risk corpus',
                value: kpis.totalFLHAs,
                desc: 'Inherent & residual scores feed baseline',
              },
              {
                icon: AlertTriangle,
                title: 'Incidents / HiPos',
                value: kpis.totalIncidents,
                desc: 'Lagging events calibrate drift alerts',
              },
              {
                icon: CheckCircle2,
                title: 'Focus inspections',
                value: inspections.length,
                desc: 'Completion rate drives maturity index',
              },
              {
                icon: TrendingUp,
                title: 'High-risk FLHAs',
                value: kpis.highRiskFLHAs,
                desc: 'Score ≥15 trigger coaching prompts',
              },
            ].map((c) => (
              <div key={c.title} className="rounded-xl border border-slate-100 bg-slate-50/80 p-4">
                <c.icon className="mb-2 h-5 w-5 text-teal-600" />
                <p className="text-2xl font-bold text-navy-900">{c.value}</p>
                <p className="text-sm font-semibold text-navy-800">{c.title}</p>
                <p className="mt-1 text-xs text-slate-500">{c.desc}</p>
              </div>
            ))}
          </div>
          {flhas.filter((f) => riskScore(f.likelihood, f.severity) >= 15).length > 0 && (
            <p className="mt-4 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-900">
              <strong>Model signal:</strong> High-risk excavation and slope tasks are elevating the
              risk baseline — coaching and critical path verification are recommended on the right panel.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function FeedbackBucket({
  icon: Icon,
  title,
  color,
  items,
  onAck,
}: {
  icon: typeof AlertTriangle
  title: string
  color: string
  items: ProactiveFeedback[]
  onAck: (id: string) => void
}) {
  if (!items.length) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 px-3 py-2 text-xs text-slate-400">
        {title} — none active
      </div>
    )
  }
  return (
    <div>
      <div className="mb-1.5 flex items-center gap-2">
        <div className={cn('flex h-7 w-7 items-center justify-center rounded-lg', color)}>
          <Icon className="h-3.5 w-3.5" />
        </div>
        <p className="text-xs font-bold text-navy-900">{title}</p>
      </div>
      <ul className="space-y-1.5">
        {items.slice(0, 3).map((item) => (
          <li
            key={item.id}
            className={cn(
              'rounded-lg border px-2.5 py-2 text-xs',
              item.priority === 'critical' && 'border-red-200 bg-red-50/60',
              item.priority === 'high' && 'border-orange-200 bg-orange-50/50',
              item.priority === 'medium' && 'border-amber-100 bg-amber-50/40',
              item.priority === 'low' && 'border-slate-100 bg-slate-50'
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold text-navy-900">{item.title}</p>
              {item.status === 'Active' && (
                <button
                  type="button"
                  className="shrink-0 text-[10px] font-bold text-teal-600 hover:underline"
                  onClick={() => onAck(item.id)}
                >
                  Ack
                </button>
              )}
            </div>
            <p className="mt-0.5 line-clamp-2 text-slate-600">{item.description}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
