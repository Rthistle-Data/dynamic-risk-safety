import { useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { cn, formatDate, riskScore } from '@/lib/utils'
import { LIKELIHOOD_LABELS, SEVERITY_LABELS } from '@/data/constants'
import type { FLHARecord } from '@/types'

export interface HeatCellData {
  likelihood: number
  severity: number
  count: number
  score: number
  items: FLHARecord[]
}

/** Fixed risk-band colors (classic HSE matrix look) with count-based depth */
function tileStyle(score: number, count: number, maxCount: number): string {
  if (count === 0) {
    return 'bg-slate-100/90 text-slate-300 border-slate-200/80 dark:bg-slate-800/60 dark:text-slate-600 dark:border-slate-700'
  }
  const depth = Math.min(1, 0.4 + (count / Math.max(1, maxCount)) * 0.6)
  // Score bands: 1-4 low, 5-9 med, 10-15 high, 16-25 critical
  if (score <= 4) {
    return depth > 0.75
      ? 'bg-emerald-500 text-white border-emerald-600 shadow-inner'
      : depth > 0.5
        ? 'bg-emerald-400 text-emerald-950 border-emerald-500'
        : 'bg-emerald-300 text-emerald-950 border-emerald-400'
  }
  if (score <= 9) {
    return depth > 0.75
      ? 'bg-amber-400 text-amber-950 border-amber-500 shadow-inner'
      : depth > 0.5
        ? 'bg-amber-300 text-amber-950 border-amber-400'
        : 'bg-yellow-200 text-amber-950 border-yellow-300'
  }
  if (score <= 15) {
    return depth > 0.75
      ? 'bg-orange-500 text-white border-orange-600 shadow-inner'
      : depth > 0.5
        ? 'bg-orange-400 text-orange-950 border-orange-500'
        : 'bg-orange-300 text-orange-950 border-orange-400'
  }
  return depth > 0.75
    ? 'bg-red-600 text-white border-red-700 shadow-inner'
    : depth > 0.5
      ? 'bg-red-500 text-white border-red-600'
      : 'bg-red-400 text-white border-red-500'
}

export function RiskHeatmap({
  flhas,
  className,
  onCellClick,
}: {
  flhas: FLHARecord[]
  className?: string
  onCellClick?: (cell: HeatCellData) => void
}) {
  const [hover, setHover] = useState<HeatCellData | null>(null)
  const [selected, setSelected] = useState<HeatCellData | null>(null)

  const { matrix, maxCount } = useMemo(() => {
    const m: HeatCellData[][] = Array.from({ length: 5 }, (_, li) =>
      Array.from({ length: 5 }, (_, si) => ({
        likelihood: 5 - li,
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
      m[row]![col]!.count += 1
      m[row]![col]!.items.push(f)
      max = Math.max(max, m[row]![col]!.count)
    })
    return { matrix: m, maxCount: max }
  }, [flhas])

  const openCell = (cell: HeatCellData) => {
    if (cell.count === 0) return
    setSelected(cell)
    onCellClick?.(cell)
  }

  return (
    <div className={cn('w-full', className)}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-navy-900 dark:text-white">Risk matrix</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Likelihood × Severity · click a tile to inspect FLHAs · intensity = volume
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-semibold dark:border-slate-700 dark:bg-slate-900/80">
          <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
            <span className="h-3 w-3 rounded-sm bg-emerald-400 ring-1 ring-black/5" /> Low
          </span>
          <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
            <span className="h-3 w-3 rounded-sm bg-amber-300 ring-1 ring-black/5" /> Med
          </span>
          <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
            <span className="h-3 w-3 rounded-sm bg-orange-400 ring-1 ring-black/5" /> High
          </span>
          <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
            <span className="h-3 w-3 rounded-sm bg-red-500 ring-1 ring-black/5" /> Critical
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-b from-slate-50 to-white p-3 shadow-sm dark:border-slate-700 dark:from-slate-900/80 dark:to-slate-950 sm:p-4">
        <div className="flex gap-2 sm:gap-3">
          <div className="flex w-5 shrink-0 flex-col items-center justify-center sm:w-6">
            <span className="rotate-[-90deg] whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
              Likelihood
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="grid grid-cols-[auto_1fr] gap-2">
              <div className="flex flex-col justify-around py-0.5 text-right text-[10px] font-bold tabular-nums text-slate-500 dark:text-slate-400">
                {[5, 4, 3, 2, 1].map((n) => (
                  <div key={n} className="flex h-14 items-center justify-end pr-1 sm:h-16 md:h-[4.5rem]">
                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">{n}</span>
                  </div>
                ))}
              </div>

              <div className="grid grid-rows-5 gap-1.5 sm:gap-2">
                {matrix.map((row, ri) => (
                  <div key={ri} className="grid grid-cols-5 gap-1.5 sm:gap-2">
                    {row.map((cell) => {
                      const isSelected =
                        selected?.likelihood === cell.likelihood &&
                        selected?.severity === cell.severity
                      const isHover =
                        hover?.likelihood === cell.likelihood && hover?.severity === cell.severity
                      return (
                        <button
                          key={`${cell.likelihood}-${cell.severity}`}
                          type="button"
                          className={cn(
                            'heatmap-cell relative flex h-14 flex-col items-center justify-center rounded-xl border text-sm font-extrabold sm:h-16 md:h-[4.5rem]',
                            tileStyle(cell.score, cell.count, maxCount),
                            cell.count > 0 ? 'cursor-pointer' : 'cursor-default',
                            (isSelected || isHover) && cell.count > 0 && 'heatmap-cell-active'
                          )}
                          onMouseEnter={() => setHover(cell)}
                          onMouseLeave={() => setHover(null)}
                          onFocus={() => setHover(cell)}
                          onBlur={() => setHover(null)}
                          onClick={() => openCell(cell)}
                          aria-label={`Likelihood ${cell.likelihood}, severity ${cell.severity}, score ${cell.score}, ${cell.count} FLHAs`}
                        >
                          <span className="text-base font-black tabular-nums sm:text-lg">
                            {cell.count > 0 ? cell.count : '·'}
                          </span>
                          {cell.count > 0 && (
                            <span className="mt-0.5 text-[9px] font-semibold opacity-80 sm:text-[10px]">
                              {cell.score}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-2 grid grid-cols-[auto_1fr] gap-2">
              <div className="w-0" />
              <div className="grid grid-cols-5 gap-1.5 text-center text-[10px] font-bold tabular-nums text-slate-500 dark:text-slate-400 sm:gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div key={n} className="rounded-md bg-slate-100 py-0.5 dark:bg-slate-800">
                    {n}
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-1.5 text-center text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
              Severity →
            </p>
          </div>
        </div>
      </div>

      {/* Live hover strip */}
      {hover && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <p className="font-semibold text-navy-900 dark:text-white">
            L{hover.likelihood} ({LIKELIHOOD_LABELS[hover.likelihood - 1]?.label}) × S{hover.severity} (
            {SEVERITY_LABELS[hover.severity - 1]?.label}) ={' '}
            <span
              className={cn(
                hover.score >= 16
                  ? 'text-red-600'
                  : hover.score >= 10
                    ? 'text-orange-600'
                    : hover.score >= 5
                      ? 'text-amber-600'
                      : 'text-emerald-600'
              )}
            >
              {hover.score}
            </span>
          </p>
          <p className="mt-0.5 text-slate-500 dark:text-slate-400">
            {hover.count === 0
              ? 'No FLHAs in this cell — click other tiles with counts'
              : `${hover.count} assessment${hover.count !== 1 ? 's' : ''} · click tile to open list`}
          </p>
        </div>
      )}

      {/* Interactive detail panel */}
      {selected && selected.count > 0 && (
        <div className="mt-4 overflow-hidden rounded-2xl border border-navy-900/10 bg-white shadow-lg dark:border-teal-500/20 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-navy-900 px-4 py-3 text-white dark:bg-navy-950">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
                Cell detail
              </p>
              <p className="text-sm font-bold">
                L{selected.likelihood} × S{selected.severity} · score {selected.score} · {selected.count}{' '}
                FLHA{selected.count !== 1 ? 's' : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
            {selected.items.slice(0, 40).map((f) => (
              <li key={f.id} className="px-4 py-2.5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-navy-900 dark:text-slate-100">{f.task}</p>
                  <span className="tabular-nums text-xs font-bold text-slate-500">
                    {riskScore(f.likelihood, f.severity)} · {formatDate(f.date)}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {String(f.location).split('—')[0]?.trim()}
                  {f.crew ? ` · ${f.crew}` : ''}
                  {f.hazards?.length ? ` · ${f.hazards.slice(0, 2).join(', ')}` : ''}
                </p>
              </li>
            ))}
          </ul>
          {selected.items.length > 40 && (
            <p className="border-t border-slate-100 px-4 py-2 text-center text-xs text-slate-500 dark:border-slate-800">
              Showing 40 of {selected.items.length}
            </p>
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
        <p className="text-sm font-semibold text-navy-900 dark:text-white">Activity density</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Last {days} days · FLHAs + incidents
        </p>
      </div>
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {data.map((d) => {
          const t = d.total / max
          let bg = 'bg-slate-100 dark:bg-slate-800'
          if (d.total > 0) {
            if (t > 0.75) bg = 'bg-navy-900 dark:bg-teal-400'
            else if (t > 0.5) bg = 'bg-teal-600'
            else if (t > 0.25) bg = 'bg-teal-400'
            else bg = 'bg-teal-100 dark:bg-teal-900/50'
          }
          return (
            <div
              key={d.date}
              title={`${d.date}: ${d.flha} FLHA, ${d.incident} incident`}
              className={cn(
                'aspect-square rounded-md transition hover:scale-110 hover:ring-2 hover:ring-teal-500/40',
                bg
              )}
            />
          )
        })}
      </div>
      <div className="mt-3 flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
        <span>Less</span>
        <span className="h-3 w-3 rounded-sm bg-slate-100 dark:bg-slate-800" />
        <span className="h-3 w-3 rounded-sm bg-teal-100" />
        <span className="h-3 w-3 rounded-sm bg-teal-400" />
        <span className="h-3 w-3 rounded-sm bg-teal-600" />
        <span className="h-3 w-3 rounded-sm bg-navy-900 dark:bg-teal-400" />
        <span>More</span>
      </div>
    </div>
  )
}

interface IncidentRecordLike {
  date: string
}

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
        loc: loc.split('—')[0]!.trim(),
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
        <p className="text-sm font-semibold text-navy-900 dark:text-white">Risk by location</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">Average inherent risk score</p>
      </div>
      <div className="space-y-2.5">
        {rows.map((r) => (
          <div key={r.full}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium text-navy-800 dark:text-slate-200">{r.loc}</span>
              <span className="tabular-nums text-slate-500">
                {r.avg.toFixed(1)} · {r.count} FLHA
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-500',
                  r.avg >= 15
                    ? 'bg-red-500'
                    : r.avg >= 10
                      ? 'bg-orange-500'
                      : r.avg >= 6
                        ? 'bg-amber-400'
                        : 'bg-teal-600'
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
