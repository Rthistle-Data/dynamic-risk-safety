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
  SafetyInsight,
  UploadHistoryItem,
} from '@/types'
import { STORAGE_KEYS } from '@/data/constants'
import { createSampleActivity, createSampleFLHAs, createSampleIncidents } from '@/data/sampleData'
import { riskScore, uid } from '@/lib/utils'
import { toast } from 'sonner'
import { generateInsights } from '@/lib/insights'

interface DataContextValue {
  flhas: FLHARecord[]
  incidents: IncidentRecord[]
  uploads: UploadHistoryItem[]
  activity: ActivityItem[]
  insights: SafetyInsight[]
  addFLHA: (record: Omit<FLHARecord, 'id' | 'createdAt' | 'updatedAt'>) => FLHARecord
  updateFLHA: (id: string, patch: Partial<FLHARecord>) => void
  deleteFLHA: (id: string) => void
  addIncident: (record: Omit<IncidentRecord, 'id' | 'createdAt' | 'updatedAt'>) => IncidentRecord
  updateIncident: (id: string, patch: Partial<IncidentRecord>) => void
  deleteIncident: (id: string) => void
  addUpload: (item: Omit<UploadHistoryItem, 'id' | 'uploadedAt'>) => void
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

  // Persist — PRODUCTION: sync to Supabase/Firebase realtime DB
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

  const loadSampleData = useCallback(() => {
    const sampleF = createSampleFLHAs()
    const sampleI = createSampleIncidents()
    setFLHAs(sampleF)
    setIncidents(sampleI)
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
    toast.success(`Loaded ${sampleF.length} FLHAs and ${sampleI.length} incidents`)
  }, [])

  const clearAllData = useCallback(() => {
    setFLHAs([])
    setIncidents([])
    setUploads([])
    setActivity([])
    toast.message('All safety data cleared')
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
    // Mock compliance: FLHAs with residual risk reduced + closed incidents ratio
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

    // Simple period trends: last 14 days vs previous 14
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
    }
  }, [flhas, incidents])

  const value = useMemo(
    () => ({
      flhas,
      incidents,
      uploads,
      activity,
      insights,
      addFLHA,
      updateFLHA,
      deleteFLHA,
      addIncident,
      updateIncident,
      deleteIncident,
      addUpload,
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
      addFLHA,
      updateFLHA,
      deleteFLHA,
      addIncident,
      updateIncident,
      deleteIncident,
      addUpload,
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
