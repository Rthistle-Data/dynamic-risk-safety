import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type {
  ActivityItem,
  FLHARecord,
  IncidentRecord,
  InspectionRecord,
  LibraryDocument,
  ProactiveFeedback,
  SafetyInsight,
  TailgateRecord,
  UploadHistoryItem,
} from '@/types'
import { STORAGE_KEYS } from '@/data/constants'
import { createSampleActivity, createSampleFLHAs, createSampleIncidents } from '@/data/sampleData'
import {
  ACTIVE_PROJECT,
  createFieldForms,
  createSampleFeedback,
  createSampleInspections,
  createSampleTailgates,
} from '@/data/fieldSampleData'
import { SEEDED_MANUALS } from '@/data/manualLibrary'
import { DAILY_TAILGATE_FORM, TAILGATE_TOC_FILE, TAILGATE_TOPICS } from '@/data/tailgateLibrary'
import { riskScore, uid } from '@/lib/utils'
import { toast } from 'sonner'
import { generateInsights } from '@/lib/insights'

function buildSeededDocuments(): LibraryDocument[] {
  const now = new Date().toISOString()
  const tailgates: LibraryDocument[] = TAILGATE_TOPICS.map((t) => ({
    id: t.id,
    title: `${t.code} — ${t.title}`,
    fileName: t.fileName,
    category: 'Tailgate Topic' as const,
    description: t.summary,
    href: t.href,
    source: 'seeded' as const,
    topicCode: t.code,
    uploadedAt: now,
  }))
  const toc: LibraryDocument = {
    id: 'toc-tailgate',
    title: TAILGATE_TOC_FILE.title,
    fileName: TAILGATE_TOC_FILE.fileName,
    category: 'Form Template',
    description: 'Table of contents for the DRS Tailgate Topic Library (46 topics).',
    href: TAILGATE_TOC_FILE.href,
    source: 'seeded',
    uploadedAt: now,
  }
  const daily: LibraryDocument = {
    id: 'daily-tg-form',
    title: DAILY_TAILGATE_FORM.title,
    fileName: DAILY_TAILGATE_FORM.fileName,
    category: 'Form Template',
    description: 'Daily tailgate meeting attendance and discussion form.',
    href: DAILY_TAILGATE_FORM.href,
    source: 'seeded',
    uploadedAt: now,
  }
  const manuals: LibraryDocument[] = SEEDED_MANUALS.map((m) => ({
    id: m.id,
    title: m.title,
    fileName: m.fileName,
    category: m.category === 'Work Procedure' ? 'Work Procedure' : 'Safety Manual',
    description: m.description,
    href: m.href,
    source: 'seeded',
    uploadedAt: now,
  }))
  return [toc, daily, ...manuals, ...tailgates]
}

interface DataContextValue {
  flhas: FLHARecord[]
  incidents: IncidentRecord[]
  uploads: UploadHistoryItem[]
  activity: ActivityItem[]
  insights: SafetyInsight[]
  tailgates: TailgateRecord[]
  inspections: InspectionRecord[]
  feedback: ProactiveFeedback[]
  documents: LibraryDocument[]
  fieldForms: ReturnType<typeof createFieldForms>
  activeProject: string
  setActiveProject: (p: string) => void
  addFLHA: (record: Omit<FLHARecord, 'id' | 'createdAt' | 'updatedAt'>) => FLHARecord
  updateFLHA: (id: string, patch: Partial<FLHARecord>) => void
  deleteFLHA: (id: string) => void
  addIncident: (record: Omit<IncidentRecord, 'id' | 'createdAt' | 'updatedAt'>) => IncidentRecord
  updateIncident: (id: string, patch: Partial<IncidentRecord>) => void
  deleteIncident: (id: string) => void
  addUpload: (item: Omit<UploadHistoryItem, 'id' | 'uploadedAt'>) => void
  addTailgate: (record: Omit<TailgateRecord, 'id' | 'createdAt'>) => TailgateRecord
  updateInspection: (id: string, patch: Partial<InspectionRecord>) => void
  addInspection: (record: Omit<InspectionRecord, 'id' | 'createdAt'>) => InspectionRecord
  addDocument: (doc: Omit<LibraryDocument, 'id' | 'uploadedAt' | 'source'> & { source?: LibraryDocument['source'] }) => LibraryDocument
  removeDocument: (id: string) => void
  updateFeedback: (id: string, patch: Partial<ProactiveFeedback>) => void
  loadSampleData: () => void
  clearAllData: () => void
  kpis: {
    totalFLHAs: number
    totalIncidents: number
    avgRiskScore: number
    openActions: number
    complianceRate: number
    openIncidents: number
    highRiskFLHAs: number
    flhaTrend: number
    incidentTrend: number
    pendingInspections: number
    inspectionsInProgress: number
    inspectionCompletionRate: number
    activeCoaching: number
    safetyMaturity: number
    riskBaseline: number
  }
}

const DataContext = createContext<DataContextValue | null>(null)

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [flhas, setFLHAs] = useState<FLHARecord[]>(() => loadJSON(STORAGE_KEYS.flhas, []))
  const [incidents, setIncidents] = useState<IncidentRecord[]>(() =>
    loadJSON(STORAGE_KEYS.incidents, [])
  )
  const [uploads, setUploads] = useState<UploadHistoryItem[]>(() =>
    loadJSON(STORAGE_KEYS.uploads, [])
  )
  const [activity, setActivity] = useState<ActivityItem[]>(() =>
    loadJSON(STORAGE_KEYS.activity, [])
  )
  const [tailgates, setTailgates] = useState<TailgateRecord[]>(() =>
    loadJSON(STORAGE_KEYS.tailgates, [])
  )
  const [inspections, setInspections] = useState<InspectionRecord[]>(() =>
    loadJSON(STORAGE_KEYS.inspections, [])
  )
  const [feedback, setFeedback] = useState<ProactiveFeedback[]>(() =>
    loadJSON(STORAGE_KEYS.feedback, [])
  )
  const [documents, setDocuments] = useState<LibraryDocument[]>(() => {
    const stored = loadJSON<LibraryDocument[] | null>(STORAGE_KEYS.documents, null)
    if (stored && stored.length > 0) {
      const seeded = buildSeededDocuments()
      // Prefer latest seeded metadata (e.g. PDF hrefs) for seeded IDs; keep user uploads
      const byId = new Map<string, LibraryDocument>()
      for (const d of stored) {
        if (d.source === 'upload') byId.set(d.id, d)
      }
      for (const s of seeded) {
        byId.set(s.id, s)
      }
      return Array.from(byId.values())
    }
    return buildSeededDocuments()
  })
  const [activeProject, setActiveProjectState] = useState(
    () => localStorage.getItem(STORAGE_KEYS.project) || ACTIVE_PROJECT
  )

  const fieldForms = useMemo(() => createFieldForms(), [])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.flhas, JSON.stringify(flhas))
  }, [flhas])
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.incidents, JSON.stringify(incidents))
  }, [incidents])
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.uploads, JSON.stringify(uploads))
  }, [uploads])
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.activity, JSON.stringify(activity))
  }, [activity])
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.tailgates, JSON.stringify(tailgates))
  }, [tailgates])
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.inspections, JSON.stringify(inspections))
  }, [inspections])
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.feedback, JSON.stringify(feedback))
  }, [feedback])
  useEffect(() => {
    // Persist uploaded docs + metadata; drop large dataUrls if storage fails
    try {
      localStorage.setItem(STORAGE_KEYS.documents, JSON.stringify(documents))
    } catch {
      const slim = documents.map(({ dataUrl: _d, ...rest }) => rest)
      try {
        localStorage.setItem(STORAGE_KEYS.documents, JSON.stringify(slim))
      } catch {
        /* ignore quota */
      }
    }
  }, [documents])
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.project, activeProject)
  }, [activeProject])

  const setActiveProject = useCallback((p: string) => {
    setActiveProjectState(p)
    toast.message(`Active project: ${p}`)
  }, [])

  const pushActivity = useCallback((item: Omit<ActivityItem, 'id' | 'timestamp'>) => {
    setActivity((prev) =>
      [
        { ...item, id: uid('act'), timestamp: new Date().toISOString() },
        ...prev,
      ].slice(0, 50)
    )
  }, [])

  const addFLHA = useCallback(
    (record: Omit<FLHARecord, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString()
      const full: FLHARecord = { ...record, id: uid('flha'), createdAt: now, updatedAt: now }
      setFLHAs((prev) => [full, ...prev])
      pushActivity({
        type: 'flha',
        message: `FLHA added — ${record.task}`,
        meta: String(record.location),
      })
      return full
    },
    [pushActivity]
  )

  const updateFLHA = useCallback((id: string, patch: Partial<FLHARecord>) => {
    setFLHAs((prev) =>
      prev.map((f) => (f.id === id ? { ...f, ...patch, updatedAt: new Date().toISOString() } : f))
    )
  }, [])

  const deleteFLHA = useCallback((id: string) => {
    setFLHAs((prev) => prev.filter((f) => f.id !== id))
    toast.message('FLHA removed')
  }, [])

  const addIncident = useCallback(
    (record: Omit<IncidentRecord, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString()
      const full: IncidentRecord = { ...record, id: uid('inc'), createdAt: now, updatedAt: now }
      setIncidents((prev) => [full, ...prev])
      pushActivity({
        type: 'incident',
        message: `${record.type} reported`,
        meta: String(record.location),
      })
      return full
    },
    [pushActivity]
  )

  const updateIncident = useCallback((id: string, patch: Partial<IncidentRecord>) => {
    setIncidents((prev) =>
      prev.map((i) => (i.id === id ? { ...i, ...patch, updatedAt: new Date().toISOString() } : i))
    )
  }, [])

  const deleteIncident = useCallback((id: string) => {
    setIncidents((prev) => prev.filter((i) => i.id !== id))
    toast.message('Incident removed')
  }, [])

  const addUpload = useCallback(
    (item: Omit<UploadHistoryItem, 'id' | 'uploadedAt'>) => {
      const full: UploadHistoryItem = {
        ...item,
        id: uid('up'),
        uploadedAt: new Date().toISOString(),
      }
      setUploads((prev) => [full, ...prev].slice(0, 40))
      pushActivity({
        type: 'upload',
        message: `Uploaded ${item.fileName}`,
        meta: `${item.recordsCreated} record(s)`,
      })
    },
    [pushActivity]
  )

  const addTailgate = useCallback(
    (record: Omit<TailgateRecord, 'id' | 'createdAt'>) => {
      const full: TailgateRecord = {
        ...record,
        id: uid('tg'),
        createdAt: new Date().toISOString(),
      }
      setTailgates((prev) => [full, ...prev])
      pushActivity({
        type: 'tailgate',
        message: `Tailgate ${record.status.toLowerCase()} — ${record.zone}`,
        meta: record.project,
      })
      toast.success(`Tailgate recorded for ${record.zone}`)
      return full
    },
    [pushActivity]
  )

  const addInspection = useCallback(
    (record: Omit<InspectionRecord, 'id' | 'createdAt'>) => {
      const full: InspectionRecord = {
        ...record,
        id: uid('insp'),
        createdAt: new Date().toISOString(),
      }
      setInspections((prev) => [full, ...prev])
      pushActivity({
        type: 'inspection',
        message: `Inspection created — ${record.title}`,
        meta: record.status,
      })
      return full
    },
    [pushActivity]
  )

  const updateInspection = useCallback(
    (id: string, patch: Partial<InspectionRecord>) => {
      setInspections((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)))
      if (patch.status === 'Complete') {
        pushActivity({ type: 'inspection', message: 'Inspection marked complete', meta: id })
        toast.success('Inspection completed')
      }
    },
    [pushActivity]
  )

  const updateFeedback = useCallback((id: string, patch: Partial<ProactiveFeedback>) => {
    setFeedback((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)))
    toast.message('Feedback updated')
  }, [])

  const addDocument = useCallback(
    (
      doc: Omit<LibraryDocument, 'id' | 'uploadedAt' | 'source'> & {
        source?: LibraryDocument['source']
      }
    ) => {
      const full: LibraryDocument = {
        ...doc,
        id: uid('doc'),
        source: doc.source || 'upload',
        uploadedAt: new Date().toISOString(),
      }
      setDocuments((prev) => [full, ...prev])
      pushActivity({
        type: 'upload',
        message: `Document library: ${full.title}`,
        meta: full.category,
      })
      toast.success(`Added to library: ${full.title}`)
      return full
    },
    [pushActivity]
  )

  const removeDocument = useCallback((id: string) => {
    setDocuments((prev) => {
      const target = prev.find((d) => d.id === id)
      if (!target) return prev
      if (target.source === 'seeded') {
        toast.error('Seeded library documents cannot be removed')
        return prev
      }
      toast.message('Document removed')
      return prev.filter((d) => d.id !== id)
    })
  }, [])

  const loadSampleData = useCallback(() => {
    const sampleF = createSampleFLHAs()
    const sampleI = createSampleIncidents()
    const sampleT = createSampleTailgates()
    const sampleInsp = createSampleInspections()
    const sampleFb = createSampleFeedback()
    setFLHAs(sampleF)
    setIncidents(sampleI)
    setTailgates(sampleT)
    setInspections(sampleInsp)
    setFeedback(sampleFb)
    setActivity(createSampleActivity(sampleF, sampleI))
    setUploads([
      {
        id: uid('up'),
        fileName: 'sample_flha_batch.csv',
        fileType: 'CSV',
        category: 'FLHA',
        status: 'completed',
        recordsCreated: sampleF.length,
        uploadedAt: new Date().toISOString(),
        size: '48 KB',
      },
      {
        id: uid('up'),
        fileName: 'sample_incidents.xlsx',
        fileType: 'XLSX',
        category: 'Incident',
        status: 'completed',
        recordsCreated: sampleI.length,
        uploadedAt: new Date().toISOString(),
        size: '32 KB',
      },
    ])
    toast.success(
      `Loaded sample: ${sampleF.length} FLHAs (~6 mo), ${sampleI.length} incidents, ${sampleInsp.length} inspections`
    )
  }, [])

  const clearAllData = useCallback(() => {
    setFLHAs([])
    setIncidents([])
    setUploads([])
    setActivity([])
    setTailgates([])
    setInspections([])
    setFeedback([])
    setDocuments(buildSeededDocuments())
    toast.message('All safety data cleared (library resets to seeded manuals & tailgates)')
  }, [])

  const insights = useMemo(() => generateInsights(flhas, incidents), [flhas, incidents])

  const kpis = useMemo(() => {
    const totalFLHAs = flhas.length
    const totalIncidents = incidents.length
    const scores = flhas.map((f) => riskScore(f.likelihood, f.severity))
    const avgRiskScore =
      scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0
    const openActions = incidents.reduce((sum, i) => sum + (i.openActions || 0), 0)
    const openIncidents = incidents.filter((i) => i.status !== 'Closed').length
    const highRiskFLHAs = flhas.filter((f) => riskScore(f.likelihood, f.severity) >= 15).length
    const residualOk = flhas.filter(
      (f) => riskScore(f.residualLikelihood, f.residualSeverity) < riskScore(f.likelihood, f.severity)
    ).length
    const closed = incidents.filter((i) => i.status === 'Closed').length
    const complianceRate =
      totalFLHAs + totalIncidents === 0
        ? 100
        : Math.min(
            99,
            Math.round(
              ((residualOk + closed) / Math.max(1, totalFLHAs + totalIncidents)) * 100 + 12
            )
          )

    const now = Date.now()
    const d14 = 14 * 86400000
    const recentF = flhas.filter((f) => now - new Date(f.date).getTime() <= d14).length
    const prevF = flhas.filter((f) => {
      const t = now - new Date(f.date).getTime()
      return t > d14 && t <= d14 * 2
    }).length
    const recentI = incidents.filter((i) => now - new Date(i.date).getTime() <= d14).length
    const prevI = incidents.filter((i) => {
      const t = now - new Date(i.date).getTime()
      return t > d14 && t <= d14 * 2
    }).length
    const flhaTrend = prevF === 0 ? (recentF > 0 ? 100 : 0) : Math.round(((recentF - prevF) / prevF) * 100)
    const incidentTrend =
      prevI === 0 ? (recentI > 0 ? 100 : 0) : Math.round(((recentI - prevI) / prevI) * 100)

    const pendingInspections = inspections.filter(
      (i) => i.status === 'Pending' || i.status === 'Overdue'
    ).length
    const inspectionsInProgress = inspections.filter(
      (i) => i.status === 'In Progress' || i.status === 'Active'
    ).length
    const inspectionCompletionRate =
      inspections.length === 0
        ? 0
        : Math.round(
            (inspections.filter((i) => i.status === 'Complete').length / inspections.length) * 100
          )
    const activeCoaching = feedback.filter(
      (f) => f.status === 'Active' && f.type === 'Field Coaching Prompt'
    ).length

    // Safety maturity index 0-100 from leading indicators
    const inspScore = inspectionCompletionRate
    const residualScore =
      totalFLHAs === 0 ? 70 : Math.round((residualOk / totalFLHAs) * 100)
    const nearMissShare =
      totalIncidents === 0
        ? 50
        : Math.round(
            (incidents.filter((i) => i.type === 'Near Miss').length / totalIncidents) * 100
          )
    const safetyMaturity = Math.min(
      99,
      Math.round(inspScore * 0.35 + residualScore * 0.35 + nearMissShare * 0.15 + complianceRate * 0.15)
    )

    const riskBaseline =
      scores.length > 0 ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length / 25) * 100) : 42

    return {
      totalFLHAs,
      totalIncidents,
      avgRiskScore: Math.round(avgRiskScore * 10) / 10,
      openActions,
      complianceRate,
      openIncidents,
      highRiskFLHAs,
      flhaTrend,
      incidentTrend,
      pendingInspections,
      inspectionsInProgress,
      inspectionCompletionRate,
      activeCoaching,
      safetyMaturity,
      riskBaseline,
    }
  }, [flhas, incidents, inspections, feedback])

  const value = useMemo(
    () => ({
      flhas,
      incidents,
      uploads,
      activity,
      insights,
      tailgates,
      inspections,
      feedback,
      documents,
      fieldForms,
      activeProject,
      setActiveProject,
      addFLHA,
      updateFLHA,
      deleteFLHA,
      addIncident,
      updateIncident,
      deleteIncident,
      addUpload,
      addTailgate,
      updateInspection,
      addInspection,
      addDocument,
      removeDocument,
      updateFeedback,
      loadSampleData,
      clearAllData,
      kpis,
    }),
    [
      flhas,
      incidents,
      uploads,
      activity,
      insights,
      tailgates,
      inspections,
      feedback,
      documents,
      fieldForms,
      activeProject,
      setActiveProject,
      addFLHA,
      updateFLHA,
      deleteFLHA,
      addIncident,
      updateIncident,
      deleteIncident,
      addUpload,
      addTailgate,
      updateInspection,
      addInspection,
      addDocument,
      removeDocument,
      updateFeedback,
      loadSampleData,
      clearAllData,
      kpis,
    ]
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used within DataProvider')
  return ctx
}
