import type {
  ActivityItem,
  FLHARecord,
  HazardCategory,
  IncidentRecord,
  IncidentStatus,
  IncidentType,
  Location,
} from '@/types'
import { HAZARD_CATEGORIES, INCIDENT_TYPES, LOCATIONS, TASKS } from '@/data/constants'
import { uid } from '@/lib/utils'

/** Deterministic PRNG so demo datasets stay stable across reloads */
function mulberry32(seed: number) {
  return function next() {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)]!
}

function pickN<T>(rng: () => number, arr: readonly T[], n: number): T[] {
  const copy = [...arr]
  const out: T[] = []
  const count = Math.min(n, copy.length)
  for (let i = 0; i < count; i++) {
    const idx = Math.floor(rng() * copy.length)
    out.push(copy.splice(idx, 1)[0]!)
  }
  return out
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n))
}

function daysAgo(n: number): string {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() - n)
  return d.toISOString().slice(0, 10)
}

function dateParts(daysBack: number) {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() - daysBack)
  return {
    date: d.toISOString().slice(0, 10),
    month: d.getMonth(), // 0-11
    dow: d.getDay(), // 0 Sun
    iso: d.toISOString(),
  }
}

const CREWS = [
  'Crew A — Mainline',
  'Crew B — Excavation',
  'Crew C — Welding',
  'Stringing Crew A',
  'Stringing Crew B',
  'HDD Support Team',
  'ROW Prep',
  'Weld Crew 3',
  'Mechanical Ops',
  'Yard Team',
  'Valve Maintenance',
  'Traffic Control',
  'Sideboom Operators',
  'Coating Prep',
  'Hydrotest Crew',
  'Scaffold Team',
  'Night Ops',
  'Turnaround Team',
] as const

const SUPERVISORS = [
  'Mike Chen',
  'Sarah Okonkwo',
  'Tom Bradley',
  'Lisa Nguyen',
  'Chris Patel',
  'Dana Ruiz',
  'Alex Morgan',
  'Jordan Ellis',
  'Priya Shah',
  'Marcus Webb',
  'Elena Vasquez',
  'Sam Okada',
] as const

const PPE_SETS = [
  'Hard hat, hi-vis, steel toe, eye protection, gloves',
  'Hard hat, hearing protection, hi-vis, safety glasses',
  'Hard hat, gloves, steel toe, hi-vis',
  'Harness, hard hat chin strap, traction footwear',
  'Welding helmet, FR clothing, leather gauntlets',
  'FR coveralls, voltage-rated gloves for electrical isolation',
  'Hard hat, hi-vis, gloves, safety boots',
  'Standard site PPE',
  'Harness, 4-gas monitor, SCBA staged',
  'Class 3 hi-vis, hard hat',
  'Standard + radio',
  'Air-fed hood, coveralls, hearing protection',
  'Face shield, chemical gloves, FR clothing',
  'Life jacket / PFD, hard hat, steel toe',
]

const CONTROL_PHRASES = [
  'Competent person inspection completed before work starts',
  'Exclusion / kill radius marked and briefed to all trades',
  'Utility locates verified and visible at work face',
  'Spotter assigned with dedicated radio channel',
  'Pre-use equipment walkaround logged',
  'Permit / JSA reviewed with full crew sign-off',
  'Weather hold criteria defined and understood',
  'Housekeeping and travel lanes clear of trip hazards',
  'Emergency muster and first aid locations confirmed',
  'Change of condition stop-work authority reinforced',
  'Mechanical lift preferred over manual handling',
  'Tag lines mandatory; no under-suspended loads',
  'Zero-energy verification with dual sign-off',
  'Continuous gas monitoring while space occupied',
  'Fire watch staged with extinguisher ready',
]

/** Task → typical primary hazards (realistic pairing) */
const TASK_HAZARDS: Record<string, HazardCategory[]> = {
  'Ground disturbance / excavation': ['Excavation / Trench', 'Struck By / Against', 'Mobile Equipment'],
  'Hydrovac daylighting': ['Excavation / Trench', 'Pressure / Stored Energy', 'Struck By / Against'],
  'Pipe handling & stringing': ['Struck By / Against', 'Caught In / Between', 'Mobile Equipment'],
  'Mainline welding': ['Hot Work / Welding', 'Chemical / WHMIS', 'Noise / Vibration'],
  'Coating & wrapping': ['Chemical / WHMIS', 'Manual Handling', 'Slips / Trips'],
  'Mobile equipment operation': ['Mobile Equipment', 'Struck By / Against', 'Caught In / Between'],
  'Crane / sideboom lift': ['Struck By / Against', 'Caught In / Between', 'Mobile Equipment'],
  'Scaffold erection': ['Falls from Height', 'Struck By / Against', 'Manual Handling'],
  'Confined space entry': ['Confined Space', 'Chemical / WHMIS', 'Pressure / Stored Energy'],
  'LOTO isolation': ['Pressure / Stored Energy', 'Electrical', 'Confined Space'],
  'Abrasive blasting': ['Chemical / WHMIS', 'Noise / Vibration', 'Slips / Trips'],
  'Hydrostatic testing': ['Pressure / Stored Energy', 'Struck By / Against', 'Environmental / Weather'],
  'HDD support operations': ['Pressure / Stored Energy', 'Noise / Vibration', 'Struck By / Against'],
  'Steep slope work': ['Falls from Height', 'Slips / Trips', 'Environmental / Weather'],
  'Traffic management': ['Traffic / Public Interface', 'Struck By / Against', 'Mobile Equipment'],
  'Material staging': ['Manual Handling', 'Struck By / Against', 'Mobile Equipment'],
}

function weatherFor(month: number, rng: () => number, shift: string): string {
  const winter = month === 11 || month <= 2
  const summer = month >= 5 && month <= 8
  const options = winter
    ? [
        'Clear, -8°C, frost in AM',
        'Light snow, -4°C',
        'Overcast, -12°C, wind chill',
        'Clear, -2°C, ice risk on ramps',
        'Snow squalls, visibility reduced',
      ]
    : summer
      ? [
          'Sunny, 28°C, heat stress caution',
          'Partly cloudy, 24°C',
          'Humid, 31°C, thunderstorms afternoon',
          'Clear, 22°C, dusty ROW',
          'Hazy, 29°C, smoke advisory nearby',
        ]
      : [
          'Clear, 12°C',
          'Overcast, wind 20 km/h',
          'Light rain, 8°C',
          'Partly cloudy, 15°C',
          'Fog / low visibility AM',
          'Windy, 10°C',
        ]
  let w = pick(rng, options)
  if (shift === 'Night' || shift === 'Evening') {
    w += shift === 'Night' ? ' — night operations' : ' — dusk lighting required'
  }
  return w
}

function shiftFor(rng: () => number, location: string): 'Day' | 'Evening' | 'Night' {
  const r = rng()
  if (location.includes('Fabrication') || location.includes('HDD')) {
    if (r < 0.18) return 'Evening'
    if (r < 0.24) return 'Night'
  }
  if (r < 0.12) return 'Evening'
  if (r < 0.16) return 'Night'
  return 'Day'
}

/**
 * Build 120 FLHAs across ~6 months with seasonal risk drift,
 * task/location realism, residual risk reduction, and crew diversity.
 */
export function createSampleFLHAs(): FLHARecord[] {
  const rng = mulberry32(20260718)
  const TARGET = 120
  const SPAN_DAYS = 180 // ~6 months
  const rows: FLHARecord[] = []

  for (let i = 0; i < TARGET; i++) {
    // Cluster more activity on weekdays; denser near recent weeks for trend charts
    let daysBack = Math.floor(rng() * SPAN_DAYS)
    // Bias: 35% of records in last 45 days
    if (rng() < 0.35) daysBack = Math.floor(rng() * 45)
    // Bias: fewer pure weekend-only tasks
    let { date, month, dow, iso } = dateParts(daysBack)
    if (dow === 0 || dow === 6) {
      if (rng() < 0.55) {
        daysBack = Math.min(SPAN_DAYS - 1, daysBack + (dow === 0 ? 1 : 2))
        ;({ date, month, dow, iso } = dateParts(daysBack))
      }
    }

    const task = pick(rng, TASKS)
    const location = pick(rng, LOCATIONS) as Location
    const crew = pick(rng, CREWS)
    const supervisor = pick(rng, SUPERVISORS)
    const shift = shiftFor(rng, location)

    // Base risk by task type
    const primaryHazards = TASK_HAZARDS[task] || pickN(rng, HAZARD_CATEGORIES, 2)
    const extra =
      rng() < 0.45 ? pickN(rng, HAZARD_CATEGORIES.filter((h) => !primaryHazards.includes(h)), 1) : []
    const hazards = [...primaryHazards.slice(0, 2 + (rng() < 0.4 ? 1 : 0)), ...extra].slice(0, 4) as HazardCategory[]

    // Seasonal and situational risk bumps
    let L = 2 + Math.floor(rng() * 3) // 2-4
    let S = 2 + Math.floor(rng() * 3) // 2-4

    // Winter elevates slips / environmental / excavation
    if (month === 11 || month <= 2) {
      if (hazards.some((h) => h.includes('Slip') || h.includes('Environmental') || h.includes('Excavation'))) {
        L = clamp(L + 1, 1, 5)
        S = clamp(S + (rng() < 0.4 ? 1 : 0), 1, 5)
      }
    }
    // Summer heat / fatigue on outdoor tasks
    if (month >= 5 && month <= 8 && !location.includes('Fabrication')) {
      if (rng() < 0.25) L = clamp(L + 1, 1, 5)
    }
    // Night/evening: traffic, lighting, slips
    if (shift !== 'Day') {
      L = clamp(L + (rng() < 0.5 ? 1 : 0), 1, 5)
      S = clamp(S + (rng() < 0.3 ? 1 : 0), 1, 5)
    }
    // High-energy tasks skew severity up
    if (
      task.includes('LOTO') ||
      task.includes('Confined') ||
      task.includes('Hydrostatic') ||
      task.includes('Crane') ||
      task.includes('Steep')
    ) {
      S = clamp(S + 1, 1, 5)
    }
    // End-of-month production pressure (last 4 days of month) → slightly higher likelihood
    const dayOfMonth = new Date(date + 'T12:00:00').getDate()
    if (dayOfMonth >= 27 && rng() < 0.4) L = clamp(L + 1, 1, 5)

    // Rare extreme scores for heatmap coverage
    if (rng() < 0.06) {
      L = 4 + (rng() < 0.5 ? 1 : 0)
      S = 4 + (rng() < 0.5 ? 1 : 0)
    }
    // Occasional low residual-friendly low inherent
    if (rng() < 0.12) {
      L = 1 + Math.floor(rng() * 2)
      S = 1 + Math.floor(rng() * 2)
    }

    const residualLikelihood = clamp(L - (1 + (rng() < 0.5 ? 1 : 0)), 1, L)
    const residualSeverity = clamp(S - (rng() < 0.35 ? 1 : 0), 1, S)

    const controlCount = 2 + Math.floor(rng() * 3)
    const controls = pickN(rng, CONTROL_PHRASES, controlCount).join('; ')

    const notesPool = [
      undefined,
      undefined,
      undefined,
      'Utility owner on site for live-line proximity',
      'Change of conditions mid-shift — FLHA re-briefed',
      'New worker orientation completed before task',
      'Client HSE walkthrough scheduled same day',
      'Spill kit staged; secondary containment verified',
      'Previous near-miss in area — extra coaching today',
      'Permit expires 16:00 — no overtime without re-issue',
      'Mud/clay conditions; spoils setback increased',
      'Public interface: school bus route 07:30–08:15',
    ]
    const notes = pick(rng, notesPool)

    // createdAt slightly after work date morning
    const created = new Date(date + 'T00:00:00')
    created.setHours(6 + Math.floor(rng() * 4), Math.floor(rng() * 60), 0, 0)

    rows.push({
      id: `flha_sample_${i + 1}`,
      date,
      location,
      task,
      crew,
      supervisor,
      hazards,
      likelihood: L,
      severity: S,
      residualLikelihood,
      residualSeverity,
      controls,
      ppe: pick(rng, PPE_SETS),
      shift,
      weather: weatherFor(month, rng, shift),
      notes,
      source: 'sample',
      userName: supervisor,
      crewName: crew,
      createdAt: created.toISOString(),
      updatedAt: created.toISOString(),
    })
  }

  // Sort newest first for natural list order
  rows.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  // Stable IDs after sort
  return rows.map((r, i) => ({ ...r, id: `flha_sample_${i + 1}` }))
}

/**
 * ~35 incidents across the same ~6-month window, correlated with higher-risk work.
 */
export function createSampleIncidents(): IncidentRecord[] {
  const rng = mulberry32(20260719)
  const TARGET = 36
  const SPAN_DAYS = 180
  const reporters = [
    'J. Doe',
    'S. Okonkwo',
    'T. Bradley',
    'L. Nguyen',
    'C. Patel',
    'D. Ruiz',
    'Yard Lead',
    'Gate Control',
    'Field Tech',
    'Night Supervisor',
  ]

  const templates: {
    type: IncidentType
    severity: number
    description: string
    rootCause: string
    immediateActions: string
    correctiveActions: string
  }[] = [
    {
      type: 'Near Miss',
      severity: 4,
      description:
        'Excavator bucket swung within kill radius of pedestrian walkway. Spotter delayed radio call. No contact.',
      rootCause: 'Complacency / incomplete exclusion zone after lunch restart',
      immediateActions: 'Work stopped, exclusion re-established, toolbox restart conducted',
      correctiveActions: 'Repaint kill radius daily; pre-restart checklist on FLHA',
    },
    {
      type: 'First Aid',
      severity: 2,
      description: 'Worker twisted ankle on uneven ground near temporary lighting gap during evening shift.',
      rootCause: 'Inadequate temporary lighting on pedestrian path',
      immediateActions: 'First aid applied, area coned, temporary light relocated',
      correctiveActions: 'Lighting audit for evening ops; additional LED towers',
    },
    {
      type: 'Property Damage',
      severity: 3,
      description: 'Pipe joint contact with sideboom outrigger pad during swing. Minor coating damage.',
      rootCause: 'Miscommunication between operator and rigger on swing path',
      immediateActions: 'Load landed safely, coating inspected, lift plan reviewed',
      correctiveActions: 'Hand-signal refresh; dual radio for critical lifts',
    },
    {
      type: 'High Potential Event',
      severity: 5,
      description:
        'Worker stepped outside fall-protection envelope on steep slope during rope reposition. Self-corrected.',
      rootCause: 'Task fixation — pipe alignment over anchorage position',
      immediateActions: 'Stop work, re-anchor, coach on last safe moment',
      correctiveActions: 'Buddy check for anchorage moves; steep-slope critical step on JSA',
    },
    {
      type: 'Near Miss',
      severity: 3,
      description: 'Hot slag landed near flammable rag pile outside designated hot work zone.',
      rootCause: 'Housekeeping drift and incomplete fire watch perimeter',
      immediateActions: 'Rags removed, fire watch extended, area cleaned',
      correctiveActions: 'Daily hot work zone audit; FR rag bins only',
    },
    {
      type: 'Medical Treatment',
      severity: 3,
      description: 'Finger laceration while manually shifting steel skid without mechanical assist.',
      rootCause: 'Manual handling when forklift available; time pressure',
      immediateActions: 'First aid, clinic referral, task paused',
      correctiveActions: 'Mandatory mechanical lift >25 kg; coach schedule pressure',
    },
    {
      type: 'Near Miss',
      severity: 4,
      description: 'Isolation valve found partially open during pre-LOTO walkdown. Energy not fully isolated.',
      rootCause: 'Incomplete previous shift handover documentation',
      immediateActions: 'Full re-isolation, zero energy re-verified',
      correctiveActions: 'Digital LOTO board with photo evidence; dual sign-off',
    },
    {
      type: 'Vehicle Incident',
      severity: 2,
      description: 'Pickup reverse contact with soft barrier at compound entrance. No injury, minor scuff.',
      rootCause: 'Blind spot + no reverse spotter in congested entry',
      immediateActions: 'Scene secured, driver protocol initiated per policy',
      correctiveActions: 'Mandatory reverse spotter; convex mirror at gate',
    },
    {
      type: 'Environmental',
      severity: 3,
      description: 'Small hydraulic oil sheen observed at laydown after hose weep. Contained before ditch entry.',
      rootCause: 'Pre-use inspection missed hose abrasion',
      immediateActions: 'Spill pads, absorbent, hose replaced, spill report filed',
      correctiveActions: 'Weekly hose audit; spare hose kit on every excavator',
    },
    {
      type: 'Restricted Work',
      severity: 3,
      description: 'Shoulder strain during scaffold plank pass-up; modified duties 5 days.',
      rootCause: 'Repetitive overhead lift without material hoist',
      immediateActions: 'Task reassigned, ice/first aid, supervisor notified',
      correctiveActions: 'Material hoist required above 2 lifts; warm-up briefing',
    },
    {
      type: 'Lost Time Injury',
      severity: 4,
      description: 'Knee injury from slip on ice-covered ramp at compressor station. Two days lost time.',
      rootCause: 'Ice control lag after overnight freeze',
      immediateActions: 'Medical transport, ramp closed, ice melt applied',
      correctiveActions: 'Pre-dawn ice patrol checklist; heated mat at main access',
    },
    {
      type: 'High Potential Event',
      severity: 5,
      description: 'Hydrotest exclusion zone set at habitual 10 m; calculated kill radius required 22 m. Corrected before pressurization.',
      rootCause: 'Standback distance copied from last job, not calculated for today’s energy',
      immediateActions: 'Stop, recalculate, expand barriers, re-brief crew',
      correctiveActions: 'Kill-radius calculation mandatory on FLHA for pressure tests',
    },
  ]

  const statuses: IncidentStatus[] = ['Open', 'Under Investigation', 'Corrective Actions', 'Closed']
  const rows: IncidentRecord[] = []

  for (let i = 0; i < TARGET; i++) {
    let daysBack = Math.floor(rng() * SPAN_DAYS)
    if (rng() < 0.4) daysBack = Math.floor(rng() * 50)
    const { date } = dateParts(daysBack)
    const tmpl = templates[i % templates.length]!
    // Mutate severity slightly
    const severity = clamp(tmpl.severity + (rng() < 0.2 ? 1 : 0) - (rng() < 0.15 ? 1 : 0), 1, 5)
    const type =
      rng() < 0.15 ? pick(rng, INCIDENT_TYPES) : tmpl.type
    const status =
      daysBack < 7
        ? pick(rng, ['Open', 'Under Investigation'] as IncidentStatus[])
        : daysBack < 21
          ? pick(rng, ['Under Investigation', 'Corrective Actions'] as IncidentStatus[])
          : pick(rng, statuses)

    const hour = 6 + Math.floor(rng() * 12)
    const minute = Math.floor(rng() * 60)
    const time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`

    const openActions =
      status === 'Closed' ? 0 : status === 'Open' ? 1 + Math.floor(rng() * 3) : Math.floor(rng() * 3)

    const created = new Date(date + 'T00:00:00')
    created.setHours(hour, minute, 0, 0)

    rows.push({
      id: `inc_sample_${i + 1}`,
      date,
      time,
      location: pick(rng, LOCATIONS) as Location,
      type,
      severity,
      description: tmpl.description,
      rootCause: tmpl.rootCause,
      immediateActions: tmpl.immediateActions,
      correctiveActions: tmpl.correctiveActions,
      status,
      reportedBy: pick(rng, reporters),
      injuredParty:
        type === 'Near Miss' || type === 'Property Damage' || type === 'Environmental'
          ? undefined
          : pick(rng, ['Field tech', 'Labourer', 'Operator', 'Rigger', 'Welder']),
      openActions,
      source: 'sample',
      createdAt: created.toISOString(),
      updatedAt: created.toISOString(),
    })
  }

  rows.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  return rows.map((r, i) => ({ ...r, id: `inc_sample_${i + 1}` }))
}

export function createSampleActivity(flhas: FLHARecord[], incidents: IncidentRecord[]): ActivityItem[] {
  const items: ActivityItem[] = []
  flhas.slice(0, 12).forEach((f) => {
    items.push({
      id: uid('act'),
      type: 'flha',
      message: `FLHA submitted — ${f.task}`,
      timestamp: f.createdAt,
      meta: String(f.location),
    })
  })
  incidents.slice(0, 10).forEach((inc) => {
    items.push({
      id: uid('act'),
      type: 'incident',
      message: `${inc.type} reported — ${String(inc.location).split('—')[0].trim()}`,
      timestamp: inc.createdAt,
      meta: `Severity ${inc.severity}`,
    })
  })
  items.push({
    id: uid('act'),
    type: 'system',
    message: `Sample dataset loaded — ${flhas.length} FLHAs, ${incidents.length} incidents (~6 months)`,
    timestamp: new Date().toISOString(),
  })
  return items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
}
