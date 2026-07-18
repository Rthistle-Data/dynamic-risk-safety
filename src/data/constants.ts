import type { HazardCategory, IncidentType, Location, PlanTier, UserRole } from '@/types'

/** Colors matched to Logo.jpg (navy shield + cyan-teal streak) */
export const BRAND = {
  name: 'Dynamic Risk Safety',
  short: 'DRS',
  tagline: 'Proactive Safety Intelligence',
  primary: '#0A1F5C',
  primaryDark: '#061238',
  primaryMid: '#122A6B',
  accent: '#00A89A',
  accentBright: '#00B4A6',
  accentSoft: '#E6FAF8',
  warning: '#F97316',
  success: '#22C55E',
}

/** Mock admin accounts — replace with real auth (Supabase Auth / Firebase Auth) in production */
export const ADMIN_ACCOUNTS = [
  {
    email: 'admin@dynamicrisksafety.com',
    password: 'AdminPass123!',
    name: 'Chris Thistle',
    company: 'Dynamic Risk Safety',
    role: 'Admin' as UserRole,
    plan: 'enterprise' as PlanTier,
  },
  {
    email: 'safety.lead@dynamicrisksafety.com',
    password: 'Safety2026!',
    name: 'Jordan Ellis',
    company: 'Northern Pipeline Contractors',
    role: 'Safety Lead' as UserRole,
    plan: 'professional' as PlanTier,
  },
]

export const HAZARD_CATEGORIES: HazardCategory[] = [
  'Struck By / Against',
  'Caught In / Between',
  'Falls from Height',
  'Slips / Trips',
  'Mobile Equipment',
  'Excavation / Trench',
  'Confined Space',
  'Electrical',
  'Hot Work / Welding',
  'Chemical / WHMIS',
  'Noise / Vibration',
  'Manual Handling',
  'Pressure / Stored Energy',
  'Environmental / Weather',
  'Traffic / Public Interface',
  'Other',
]

export const LOCATIONS: Location[] = [
  'North Site — Pipeline Spread 4',
  'South Yard — Fabrication',
  'East Corridor — HDD Launch',
  'West ROW — Stringing',
  'Central Compound — Laydown',
  'River Crossing — Spread 2',
  'Compressor Station A',
  'Valve Site 12',
]

export const INCIDENT_TYPES: IncidentType[] = [
  'Near Miss',
  'First Aid',
  'Medical Treatment',
  'Restricted Work',
  'Lost Time Injury',
  'Property Damage',
  'Environmental',
  'Vehicle Incident',
  'High Potential Event',
]

export const LIKELIHOOD_LABELS = [
  { value: 1, label: 'Rare' },
  { value: 2, label: 'Unlikely' },
  { value: 3, label: 'Possible' },
  { value: 4, label: 'Likely' },
  { value: 5, label: 'Almost Certain' },
]

export const SEVERITY_LABELS = [
  { value: 1, label: 'Negligible' },
  { value: 2, label: 'Minor' },
  { value: 3, label: 'Moderate' },
  { value: 4, label: 'Major' },
  { value: 5, label: 'Catastrophic' },
]

export const TASKS = [
  'Ground disturbance / excavation',
  'Hydrovac daylighting',
  'Pipe handling & stringing',
  'Mainline welding',
  'Coating & wrapping',
  'Mobile equipment operation',
  'Crane / sideboom lift',
  'Scaffold erection',
  'Confined space entry',
  'LOTO isolation',
  'Abrasive blasting',
  'Hydrostatic testing',
  'HDD support operations',
  'Steep slope work',
  'Traffic management',
  'Material staging',
]

export const PRICING_TIERS = [
  {
    id: 'starter' as PlanTier,
    name: 'Trial',
    price: 0,
    period: 'forever',
    description: 'Self-serve trial for crews evaluating Dynamic Risk Safety.',
    features: [
      'Up to 25 FLHAs / month',
      'Up to 10 incident reports',
      'Interactive risk heatmap',
      'Crews & field forms',
      'Simulated document extraction only',
      'CSV export',
    ],
    cta: 'Start free trial',
    highlighted: false,
  },
  {
    id: 'professional' as PlanTier,
    name: 'Professional',
    price: 79,
    period: 'per month',
    description: 'Full analytics and real SpaceXAI extraction for growing programs.',
    features: [
      'Unlimited FLHAs & incidents',
      'Real SpaceXAI document extraction',
      'Full analytics & heatmaps',
      'Trend insights engine',
      'PDF report generation',
      'Multi-site filters',
      'Priority support',
      'Team seats (up to 25)',
    ],
    cta: 'Contact sales',
    highlighted: true,
  },
  {
    id: 'enterprise' as PlanTier,
    name: 'Enterprise',
    price: null,
    period: 'custom',
    description: 'For multi-spread contractors and owner-operators.',
    features: [
      'Everything in Professional',
      'Unlimited seats & sites',
      'SSO / SAML',
      'Custom integrations (ERP, CMMS)',
      'Dedicated success manager',
      'On-prem / private cloud option',
      'SLA & audit support',
      'White-label reports',
    ],
    cta: 'Contact sales',
    highlighted: false,
  },
]

export const STORAGE_KEYS = {
  user: 'drs_user',
  flhas: 'drs_flhas',
  incidents: 'drs_incidents',
  uploads: 'drs_uploads',
  onboarding: 'drs_onboarding_done',
  activity: 'drs_activity',
  tailgates: 'drs_tailgates',
  inspections: 'drs_inspections',
  feedback: 'drs_feedback',
  project: 'drs_active_project',
  documents: 'drs_documents',
} as const

export const FIELD_PROJECTS = [
  'Pipeline Spread 4',
  'River Crossing — Spread 2',
  'HDD Launch Corridor',
  'Compressor Station A Turnaround',
  'Fabrication Yard South',
] as const

export const ZONES = ['Zone A', 'Zone B', 'Zone C', 'Zone D', 'Laydown', 'ROW', 'Yard'] as const

export const WEATHER_OPTIONS = [
  'Clear',
  'Partly cloudy',
  'Overcast',
  'Light rain',
  'Heavy rain',
  'Snow / ice',
  'High wind',
  'Extreme heat',
  'Extreme cold',
  'Fog / low visibility',
] as const

export const PPE_OPTIONS = [
  'Hard hat',
  'Hi-vis vest / FR clothing',
  'Steel-toe boots',
  'Safety glasses',
  'Gloves',
  'Hearing protection',
  'Face shield',
  'Respirator',
  'Fall harness',
  'Fire-resistant clothing',
  'Life jacket / PFD',
] as const

