import { cn } from '@/lib/utils'
import { riskLevel } from '@/lib/utils'

const riskStyles = {
  low: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  medium: 'bg-amber-50 text-amber-800 ring-amber-600/15',
  high: 'bg-orange-50 text-orange-700 ring-orange-600/15',
  critical: 'bg-red-50 text-red-700 ring-red-600/15',
}

export function Badge({
  children,
  className,
  variant = 'default',
}: {
  children: React.ReactNode
  className?: string
  variant?: 'default' | 'teal' | 'navy' | 'outline' | 'success' | 'warning' | 'danger'
}) {
  const styles: Record<string, string> = {
    default: 'bg-slate-100 text-slate-700 ring-slate-500/10',
    teal: 'bg-teal-50 text-teal-700 ring-teal-600/15',
    navy: 'bg-navy-900 text-white ring-navy-900/10',
    outline: 'bg-white text-slate-600 ring-slate-200',
    success: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
    warning: 'bg-amber-50 text-amber-800 ring-amber-600/15',
    danger: 'bg-red-50 text-red-700 ring-red-600/15',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset',
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  )
}

export function RiskBadge({ score, className }: { score: number; className?: string }) {
  const level = riskLevel(score)
  const labels = { low: 'Low', medium: 'Medium', high: 'High', critical: 'Critical' }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset',
        riskStyles[level],
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {labels[level]} ({score})
    </span>
  )
}

export function SeverityBadge({ severity }: { severity: number }) {
  const map: Record<number, string> = {
    1: riskStyles.low,
    2: riskStyles.low,
    3: riskStyles.medium,
    4: riskStyles.high,
    5: riskStyles.critical,
  }
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset',
        map[severity] || riskStyles.medium
      )}
    >
      Sev {severity}
    </span>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    Open: riskStyles.high,
    'Under Investigation': riskStyles.medium,
    'Corrective Actions': riskStyles.high,
    Closed: riskStyles.low,
    processing: riskStyles.medium,
    completed: riskStyles.low,
    failed: riskStyles.critical,
  }
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset',
        map[status] || 'bg-slate-100 text-slate-700 ring-slate-500/10'
      )}
    >
      {status}
    </span>
  )
}
