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
  /** Crews this user belongs to */
  crewIds: string[]
  /** Currently selected crew for field work */
  activeCrewId: string | null
  notifications: {
    emailAlerts: boolean
    weeklyDigest: boolean
    incidentEscalation: boolean
  }
}

export type CrewRole = 'Lead' | 'Supervisor' | 'Member'

export interface CrewMember {
  userId: string
  name: string
  email: string
  role: CrewRole
  status: 'active' | 'left'
  joinedAt: string
}

export interface Crew {
  id: string
  name: string
  company: string
  project: string
  /** Shareable 6-char code to join */
  joinCode: string
  createdBy: string
  members: CrewMember[]
  createdAt: string
  updatedAt: string
}

export interface TailgateParticipant {
  userId: string
  name: string
  email: string
  signedOff: boolean
  signedAt?: string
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
  /** Link to volume-stored source file */
  storageHref?: string
  storageId?: string
  /** Submitting crew member */
  userId?: string
  userName?: string
  userEmail?: string
  crewId?: string
  crewName?: string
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
  storageHref?: string
  storageId?: string
  createdAt: string
  updatedAt: string
}

export type UploadCategory =
  | 'FLHA'
  | 'Incident'
  | 'Tailgate'
  | 'Manual'
  | 'Work Procedure'
  | 'Inspection'
  | 'Other'

export interface UploadHistoryItem {
  id: string
  fileName: string
  fileType: string
  category: UploadCategory
  status: 'processing' | 'completed' | 'failed'
  recordsCreated: number
  uploadedAt: string
  size: string
  /** `/api/files/:id` when saved to Railway volume */
  storageHref?: string
  storageId?: string
  storedOnVolume?: boolean
}

/** Uploaded or seeded safety document (manual, procedure, tailgate file) */
export type LibraryDocCategory =
  | 'Tailgate Topic'
  | 'Safety Manual'
  | 'Work Procedure'
  | 'Form Template'
  | 'Other'

export interface LibraryDocument {
  id: string
  title: string
  fileName: string
  category: LibraryDocCategory
  description?: string
  /** Public path or blob/object URL for open/download */
  href: string
  /** Optional base64 data URL for user uploads (small files) */
  dataUrl?: string
  size?: string
  source: 'seeded' | 'upload'
  topicCode?: string
  uploadedAt: string
  uploadedBy?: string
  /** Server volume file id when persisted on Railway storage */
  storageId?: string
  storedOnVolume?: boolean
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
  type: 'flha' | 'incident' | 'action' | 'upload' | 'system' | 'tailgate' | 'inspection'
  message: string
  timestamp: string
  meta?: string
}

/** Active Tailgate / FLHA field session (Gemini field tablet) */
export interface TailgateRecord {
  id: string
  project: string
  zone: string
  location: Location | string
  date: string
  time: string
  facilitator: string
  facilitatorId?: string
  attendees: number
  topics: string[]
  /** Links to DRS TT codes e.g. TT-005 */
  topicCodes?: string[]
  hazardsDiscussed: string[]
  stickyHazard?: string
  stickyControl?: string
  crewSignOff?: string
  /** Individual crew member participation / sign-off */
  participants?: TailgateParticipant[]
  crewId?: string
  crewName?: string
  status: 'In Progress' | 'Complete' | 'Synced'
  syncStatus: 'Online' | 'Offline' | 'Pending Sync'
  notes?: string
  createdAt: string
}

export type InspectionCategory =
  | 'Excavation / Shoring'
  | 'LOTO Verification'
  | 'Fall Protection'
  | 'Confined Space Entry'
  | 'Critical Path Verification'
  | 'Hot Work / Welding'
  | 'Mobile Equipment'
  | 'Scaffold Safety'
  | 'Site Conditions'
  | 'Traffic Management'
  | 'Hazardous Materials'
  | 'Other'

export type InspectionStatus = 'Pending' | 'In Progress' | 'Active' | 'Complete' | 'Overdue'

export interface InspectionChecklistItem {
  id: string
  text: string
  critical?: boolean
  response: 'yes' | 'no' | 'na' | 'deficiency' | ''
  comment?: string
}

/** Focus HSE Inspection (Gemini field + dashboard) */
export interface InspectionRecord {
  id: string
  title: string
  category: InspectionCategory
  location: Location | string
  crew?: string
  unit?: string
  zone?: string
  assignedTo: string
  status: InspectionStatus
  progress: number // 0-100
  dueDate: string
  startedAt?: string
  completedAt?: string
  findings: number
  priority: 'low' | 'medium' | 'high' | 'critical'
  notes?: string
  checklist?: InspectionChecklistItem[]
  createdAt: string
}

export type FeedbackType =
  | 'Field Coaching Prompt'
  | 'Toolbox Talk Target'
  | 'Critical Path Verification'
  | 'Targeted HSE Alert'
  | 'Specific Talk Topic'

/** Proactive feedback & corrective actions (Predictive dashboard) */
export interface ProactiveFeedback {
  id: string
  type: FeedbackType
  title: string
  description: string
  relatedArea?: string
  priority: 'low' | 'medium' | 'high' | 'critical'
  status: 'Active' | 'Acknowledged' | 'Closed'
  count?: number
  createdAt: string
}

/** Field form library card */
export interface FieldForm {
  id: string
  name: string
  category: string
  description: string
  lastUsed?: string
  uses: number
}

export type AppView =
  | 'overview'
  | 'predictive'
  | 'field-safety'
  | 'tailgates'
  | 'inspections'
  | 'field-forms'
  | 'library'
  | 'upload'
  | 'flha-log'
  | 'incidents'
  | 'crews'
  | 'analytics'
  | 'reports'
  | 'settings'
  | 'pricing'

/** Which structured form wizard to open from Field Forms / hub */
export type FormWizardKind = 'flha' | 'tailgate' | 'inspection' | 'incident'

export type MarketingSection = 'home' | 'features' | 'how-it-works' | 'pricing' | 'resources'
