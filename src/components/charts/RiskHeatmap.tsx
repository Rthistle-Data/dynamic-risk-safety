import { useMemo, useState } from 'react'
import { cn } from '@/lib/utils'
import { LIKELIHOOD_LABELS, SEVERITY_LABELS } from '@/data/constants'
import type { FLHARecord } from '@/types'

interface CellData {
  likelihood: number
  severity: number
  count: number
  score: number
  items: FLHARecord[]
}

function cellColor(score: number, count: number, maxCount: number) {
  if (count === 0) return 'bg-slate-50 text-slate-300 border-slate-100'
  // Base risk band color with intensity by count
  const intensity = Math.min(1, 0.35 + (count / Math.max(1, maxCount)) * 0.65)
  if (score <= 4) return cn('border-emerald-200 text-emerald-900', intensity > 0.7 ? 'bg-emerald-400' : intensity > 0.45 ? 'bg-emerald-300' : 'bg-emerald-200')
  if (score <= 9) return cn('border-amber-200 text-amber-950', intensity > 0.7 ? 'bg-amber-400' : intensity > 0.45 ? 'bg-amber-300' : 'bg-amber-200')
  if (score <= 15) return cn('border-orange-300 text-orange-950', intensity > 0.7 ? 'bg-orange-400' : intensity > 0.45 ? 'bg-orange-300' : 'bg-orange-200')
  return cn('border-red-300 text-red-950', intensity > 0.7 ? 'bg-red-500 text-white' : intensity > 0.45 ? 'bg-red-400 text-white' : 'bg-red-300')
}

export function RiskHeatmap({
  flhas,
  className,
  onCellClick,
}: {
  flhas: FLHARecord[]
  className?: string
  onCellClick?: (cell: CellData) => void
}) {
  const [hover, setHover] = useState<CellData | null>(null)

  const { matrix, maxCount } = useMemo(() => {
    const m: CellData[][] = Array.from({ length: 5 }, (_, li) =>
      Array.from({ length: 5 }, (_, si) => ({
        likelihood: 5 - li, // top row = 5
        severity: si + 1,
        count: 0,
        score: (5 - li) * (si + 1),
        items: [] as FLHARecord[],
      }))
    )
    let max = 0
    flhas.forEach((f) => {
      const L = Math.min(5, Math.max(1, f.likelihood))
      const S = Math.min(5, Math.max(1, f.severity))
      const row = 5 - L
      const col = S - 1
      m[row][col].count += 1
      m[row][col].items.push(f)
      max = Math.max(max, m[row][col].count)
    })
    return { matrix: m, maxCount: max }
  }, [flhas])

  return (
    <div className={cn('w-full', className)}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-navy-900">Risk Heatmap</p>
          <p className="text-xs text-slate-500">Likelihood × Severity · cell intensity = FLHA count</p>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-medium text-slate-500">
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-300" /> Low</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-amber-300" /> Med</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-orange-400" /> High</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-red-500" /> Critical</span>
        </div>
      </div>

      <div className="flex gap-2">
        <div className="flex w-6 shrink-0 flex-col items-center justify-center">
          <span className="rotate-[-90deg] whitespace-nowrap text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Likelihood →
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="grid grid-cols-[auto_1fr] gap-2">
            <div className="flex flex-col justify-around py-1 text-right text-[10px] font-semibold text-slate-500">
              {[5, 4, 3, 2, 1].map((n) => (
                <div key={n} className="flex h-12 sm:h-14 items-center justify-end pr-1">
                  {n}
                </div>
              ))}
            </div>
            <div className="grid grid-rows-5 gap-1.5">
              {matrix.map((row, ri) => (
                <div key={ri} className="grid grid-cols-5 gap-1.5">
                  {row.map((cell) => (
                    <button
                      key={`${cell.likelihood}-${cell.severity}`}
                      type="button"
                      className={cn(
                        'heatmap-cell relative flex h-12 sm:h-14 items-center justify-center rounded-lg border text-sm font-bold',
                        cellColor(cell.score, cell.count, maxCount),
                        cell.count > 0 && 'cursor-pointer'
                      )}
                      onMouseEnter={() => setHover(cell)}
                      onMouseLeave={() => setHover(null)}
                      onClick={() => cell.count > 0 && onCellClick?.(cell)}
                      title={`L${cell.likelihood} × S${cell.severity} = ${cell.score} · ${cell.count} FLHA(s)`}
                    >
                      {cell.count > 0 ? cell.count : '·'}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-2 grid grid-cols-[auto_1fr] gap-2">
            <div className="w-0" />
            <div className="grid grid-cols-5 gap-1.5 text-center text-[10px] font-semibold text-slate-500">
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n}>{n}</div>
              ))}
            </div>
          </div>
          <p className="mt-1 text-center text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Severity →
          </p>
        </div>
      </div>

      {hover && hover.count > 0 && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <span className="font-semibold text-navy-900">
            L{hover.likelihood} ({LIKELIHOOD_LABELS[hover.likelihood - 1].label}) × S{hover.severity} (
            {SEVERITY_LABELS[hover.severity - 1].label}) = {hover.score}
          </span>
          {' · '}
          {hover.count} assessment{hover.count !== 1 ? 's' : ''}
          {hover.items[0] && (
            <span className="text-slate-500">
              {' '}
              · e.g. {hover.items[0].task} @ {String(hover.items[0].location).split('—')[0].trim()}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

/** Calendar-style density heatmap by day */
export function CalendarHeatmap({
  flhas,
  incidents,
  days = 42,
}: {
  flhas: FLHARecord[]
  incidents: IncidentRecordLike[]
  days?: number
}) {
  const data = useMemo(() => {
    const map = new Map<string, { flha: number; incident: number }>()
    const today = new Date()
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today)
      d.setDate(d.getDate() - i)
      map.set(d.toISOString().slice(0, 10), { flha: 0, incident: 0 })
    }
    flhas.forEach((f) => {
      const key = f.date.slice(0, 10)
      if (map.has(key)) map.get(key)!.flha += 1
    })
    incidents.forEach((inc) => {
      const key = inc.date.slice(0, 10)
      if (map.has(key)) map.get(key)!.incident += 1
    })
    return Array.from(map.entries()).map(([date, v]) => ({ date, ...v, total: v.flha + v.incident }))
  }, [flhas, incidents, days])

  const max = Math.max(1, ...data.map((d) => d.total))

  return (
    <div>
      <div className="mb-3">
        <p className="text-sm font-semibold text-navy-900">Activity Density</p>
        <p className="text-xs text-slate-500">Last {days} days · FLHAs + incidents combined</p>
      </div>
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {data.map((d) => {
          const t = d.total / max
          let bg = 'bg-slate-100'
          if (d.total > 0) {
            if (t > 0.75) bg = 'bg-navy-900'
            else if (t > 0.5) bg = 'bg-teal-600'
            else if (t > 0.25) bg = 'bg-teal-400'
            else bg = 'bg-teal-100'
          }
          return (
            <div
              key={d.date}
              title={`${d.date}: ${d.flha} FLHA, ${d.incident} incident`}
              className={cn('aspect-square rounded-md transition hover:ring-2 hover:ring-navy-900/20', bg)}
            />
          )
        })}
      </div>
      <div className="mt-3 flex items-center gap-2 text-[10px] text-slate-500">
        <span>Less</span>
        <span className="h-3 w-3 rounded-sm bg-slate-100" />
        <span className="h-3 w-3 rounded-sm bg-teal-100" />
        <span className="h-3 w-3 rounded-sm bg-teal-400" />
        <span className="h-3 w-3 rounded-sm bg-teal-600" />
        <span className="h-3 w-3 rounded-sm bg-navy-900" />
        <span>More</span>
      </div>
    </div>
  )
}

interface IncidentRecordLike {
  date: string
}

/** Location-based risk intensity bars */
export function LocationHeatBars({ flhas }: { flhas: FLHARecord[] }) {
  const rows = useMemo(() => {
    const map: Record<string, { count: number; risk: number }> = {}
    flhas.forEach((f) => {
      const loc = String(f.location)
      if (!map[loc]) map[loc] = { count: 0, risk: 0 }
      map[loc].count += 1
      map[loc].risk += f.likelihood * f.severity
    })
    return Object.entries(map)
      .map(([loc, v]) => ({
        loc: loc.split('—')[0].trim(),
        full: loc,
        count: v.count,
        avg: v.risk / v.count,
      }))
      .sort((a, b) => b.avg - a.avg)
      .slice(0, 8)
  }, [flhas])

  const max = Math.max(1, ...rows.map((r) => r.avg))

  if (!rows.length) {
    return <p className="text-sm text-slate-500">No location data yet.</p>
  }

  return (
    <div>
      <div className="mb-3">
        <p className="text-sm font-semibold text-navy-900">Risk by Location</p>
        <p className="text-xs text-slate-500">Average inherent risk score</p>
      </div>
      <div className="space-y-2.5">
        {rows.map((r) => (
          <div key={r.full}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium text-navy-800">{r.loc}</span>
              <span className="tabular-nums text-slate-500">
                {r.avg.toFixed(1)} · {r.count} FLHA
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-500',
                  r.avg >= 15 ? 'bg-red-500' : r.avg >= 10 ? 'bg-orange-500' : r.avg >= 6 ? 'bg-amber-400' : 'bg-teal-600'
                )}
                style={{ width: `${(r.avg / max) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
