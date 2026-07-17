import type { FLHARecord, IncidentRecord, SafetyInsight } from '@/types'
import { riskScore, uid } from '@/lib/utils'

/** Rule-based insight engine — PRODUCTION: replace with LLM analysis over compiled safety corpus */
export function generateInsights(flhas: FLHARecord[], incidents: IncidentRecord[]): SafetyInsight[] {
  if (flhas.length === 0 && incidents.length === 0) {
    return [
      {
        id: uid('ins'),
        type: 'info',
        title: 'No data yet',
        description: 'Upload FLHAs and incident reports or load the sample dataset to unlock trend analysis.',
        recommendation: 'Go to Upload Center and click “Load Sample Dataset” for an instant demo.',
      },
    ]
  }

  const insights: SafetyInsight[] = []

  // Location risk concentration
  const locScores: Record<string, { total: number; count: number }> = {}
  flhas.forEach((f) => {
    const loc = String(f.location)
    if (!locScores[loc]) locScores[loc] = { total: 0, count: 0 }
    locScores[loc].total += riskScore(f.likelihood, f.severity)
    locScores[loc].count += 1
  })
  const locRank = Object.entries(locScores)
    .map(([loc, v]) => ({ loc, avg: v.total / v.count, count: v.count }))
    .sort((a, b) => b.avg - a.avg)
  if (locRank[0]) {
    insights.push({
      id: uid('ins'),
      type: locRank[0].avg >= 12 ? 'critical' : 'warning',
      title: `Highest risk concentration at ${locRank[0].loc.split('—')[0].trim()}`,
      description: `Average inherent risk score of ${locRank[0].avg.toFixed(1)} across ${locRank[0].count} FLHA(s).`,
      recommendation: 'Schedule a focus HSE inspection and review controls effectiveness for top tasks at this site.',
      metric: locRank[0].avg.toFixed(1),
      relatedArea: locRank[0].loc,
    })
  }

  // Hazard frequency
  const hazardCount: Record<string, number> = {}
  flhas.forEach((f) => {
    f.hazards.forEach((h) => {
      hazardCount[h] = (hazardCount[h] || 0) + 1
    })
  })
  const topHazard = Object.entries(hazardCount).sort((a, b) => b[1] - a[1])[0]
  if (topHazard) {
    const pct = Math.round((topHazard[1] / Math.max(1, flhas.length)) * 100)
    insights.push({
      id: uid('ins'),
      type: 'warning',
      title: `${topHazard[0]} appears in ${pct}% of FLHAs`,
      description: `This hazard category was identified ${topHazard[1]} time(s) — the most frequent in your dataset.`,
      recommendation: 'Add targeted toolbox talks and verify control hierarchy (eliminate → engineer → admin → PPE).',
      metric: `${pct}%`,
      relatedArea: topHazard[0],
    })
  }

  // Evening shift lighting / evening incidents
  const eveningFLHA = flhas.filter((f) => f.shift === 'Evening' || f.shift === 'Night')
  const eveningInc = incidents.filter((i) => {
    const h = parseInt(i.time?.split(':')[0] || '12', 10)
    return h >= 17 || h < 6
  })
  if (eveningFLHA.length > 0 || eveningInc.length > 0) {
    const lightingNotes = eveningFLHA.filter(
      (f) =>
        f.notes?.toLowerCase().includes('light') ||
        f.weather?.toLowerCase().includes('dusk') ||
        f.controls?.toLowerCase().includes('light')
    )
    if (lightingNotes.length > 0 || eveningInc.length > 0) {
      insights.push({
        id: uid('ins'),
        type: eveningInc.length >= 2 ? 'critical' : 'warning',
        title:
          eveningInc.length > 0
            ? `${eveningInc.length} after-hours incident(s) linked to lighting / visibility`
            : 'Elevated evening-shift lighting risk signals',
        description:
          'Evening and night operations show recurring visibility-related notes and events. Temporary lighting gaps increase slip and struck-by exposure.',
        recommendation:
          'Audit temporary lighting on pedestrian paths and equipment travel lanes before dusk; require lighting checklist on evening FLHAs.',
        metric: `+${Math.min(40, eveningInc.length * 20 + lightingNotes.length * 10)}%`,
      })
    }
  }

  // Excavation + high severity
  const excav = flhas.filter(
    (f) =>
      f.hazards.includes('Excavation / Trench') ||
      f.task.toLowerCase().includes('excav') ||
      f.task.toLowerCase().includes('trench')
  )
  const highExcav = excav.filter((f) => riskScore(f.likelihood, f.severity) >= 15)
  if (highExcav.length > 0) {
    insights.push({
      id: uid('ins'),
      type: 'critical',
      title: `High-risk excavation tasks at ${[...new Set(highExcav.map((f) => String(f.location).split('—')[0].trim()))].join(', ')}`,
      description: `${highExcav.length} excavation-related FLHA(s) sit in the high/critical risk band (score ≥ 15).`,
      recommendation: 'Verify trench shields, spoil setbacks, and competent person inspections before entry.',
      metric: String(highExcav.length),
    })
  }

  // Open corrective actions
  const openActions = incidents.reduce((s, i) => s + (i.openActions || 0), 0)
  const openInc = incidents.filter((i) => i.status !== 'Closed')
  if (openActions > 0) {
    insights.push({
      id: uid('ins'),
      type: openActions >= 5 ? 'warning' : 'info',
      title: `${openActions} open corrective action(s) across ${openInc.length} open report(s)`,
      description: 'Unresolved actions reduce learning velocity and leave residual exposure active.',
      recommendation: 'Prioritize high-severity open incidents and assign owners with due dates this week.',
      metric: String(openActions),
    })
  }

  // Positive: residual risk reduction
  const reduced = flhas.filter(
    (f) => riskScore(f.residualLikelihood, f.residualSeverity) < riskScore(f.likelihood, f.severity)
  )
  if (reduced.length > 0 && flhas.length > 0) {
    const pct = Math.round((reduced.length / flhas.length) * 100)
    insights.push({
      id: uid('ins'),
      type: 'success',
      title: `${pct}% of FLHAs show residual risk reduction after controls`,
      description: 'Control measures are measurably lowering residual risk scores across assessments.',
      recommendation: 'Codify the most effective controls into your JSA library for similar tasks.',
      metric: `${pct}%`,
    })
  }

  // Incident type mix
  const typeCount: Record<string, number> = {}
  incidents.forEach((i) => {
    typeCount[i.type] = (typeCount[i.type] || 0) + 1
  })
  const nearMiss = typeCount['Near Miss'] || 0
  if (nearMiss > 0 && incidents.length > 0) {
    insights.push({
      id: uid('ins'),
      type: 'info',
      title: `Near-miss reporting culture: ${nearMiss} of ${incidents.length} events`,
      description: 'Near misses are leading indicators — strong reporting is a positive safety maturity signal.',
      recommendation: 'Close the loop with field coaching prompts derived from near-miss themes.',
      metric: String(nearMiss),
    })
  }

  return insights.slice(0, 8)
}
