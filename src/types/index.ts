export type PlanTier = 'starter' | 'professional' | 'enterprise'
export type UserRole = 'Admin' | 'Safety Lead' | 'Supervisor' | 'HSE Coordinator' | 'Field Worker' | 'Manager'

export interface User {
  id: string
  name: string
  email: string
  company: string
  role: UserRole
  plan: PlanTier
  createdAt: string
  notifications: {
    emailAlerts: boolean
    weeklyDigest: boolean
    incidentEscalation: boolean
  }
}

export type HazardCategory =
  | 'Struck By / Against'
  | 'Caught In / Between'
  | 'Falls from Height'
  | 'Slips / Trips'
  | 'Mobile Equipment'
  | 'Excavation / Trench'
  | 'Confined Space'
  | 'Electrical'
  | 'Hot Work / Welding'
  | 'Chemical / WHMIS'
  | 'Noise / Vibration'
  | 'Manual Handling'
  | 'Pressure / Stored Energy'
  | 'Environmental / Weather'
  | 'Traffic / Public Interface'
  | 'Other'

export type Location =
  | 'North Site — Pipeline Spread 4'
  | 'South Yard — Fabrication'
  | 'East Corridor — HDD Launch'
  | 'West ROW — Stringing'
  | 'Central Compound — Laydown'
  | 'River Crossing — Spread 2'
  | 'Compressor Station A'
  | 'Valve Site 12'

export type IncidentType =
  | 'Near Miss'
  | 'First Aid'
  | 'Medical Treatment'
  | 'Restricted Work'
  | 'Lost Time Injury'
  | 'Property Damage'
  | 'Environmental'
  | 'Vehicle Incident'
  | 'High Potential Event'

export type IncidentStatus = 'Open' | 'Under Investigation' | 'Corrective Actions' | 'Closed'
export type ActionStatus = 'Open' | 'In Progress' | 'Overdue' | 'Completed'

export interface FLHARecord {
  id: string
  date: string
  location: Location | string
  task: string
  crew: string
  supervisor: string
  hazards: HazardCategory[]
  likelihood: number // 1-5
  severity: number // 1-5
  residualLikelihood: number
  residualSeverity: number
  controls: string
  ppe: string
  shift: 'Day' | 'Evening' | 'Night'
  weather: string
  notes?: string
  source: 'form' | 'upload' | 'sample'
  fileName?: string
  createdAt: string
  updatedAt: string
}

export interface IncidentRecord {
  id: string
  date: string
  time: string
  location: Location | string
  type: IncidentType
  severity: number // 1-5
  description: string
  rootCause: string
  immediateActions: string
  correctiveActions: string
  status: IncidentStatus
  reportedBy: string
  injuredParty?: string
  relatedFLHAId?: string
  openActions: number
  source: 'form' | 'upload' | 'sample'
  fileName?: string
  createdAt: string
  updatedAt: string
}

export interface UploadHistoryItem {
  id: string
  fileName: string
  fileType: string
  category: 'FLHA' | 'Incident'
  status: 'processing' | 'completed' | 'failed'
  recordsCreated: number
  uploadedAt: string
  size: string
}

export interface SafetyInsight {
  id: string
  type: 'warning' | 'info' | 'success' | 'critical'
  title: string
  description: string
  recommendation: string
  metric?: string
  relatedArea?: string
}

export interface ActivityItem {
  id: string
  type: 'flha' | 'incident' | 'action' | 'upload' | 'system'
  message: string
  timestamp: string
  meta?: string
}

export type AppView =
  | 'overview'
  | 'upload'
  | 'flha-log'
  | 'incidents'
  | 'analytics'
  | 'reports'
  | 'settings'
  | 'pricing'

export type MarketingSection = 'home' | 'features' | 'how-it-works' | 'pricing' | 'resources'
