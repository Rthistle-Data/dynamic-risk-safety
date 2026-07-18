import type { HazardCategory, IncidentType } from '@/types'
import {
  extractLocalText,
  isImageFile,
  isPdfFile,
  readFileAsBase64,
  readFileAsDataUrl,
} from '@/lib/documentText'

export type ExtractKind = 'flha' | 'incident'

export interface ExtractedFLHA {
  date: string
  location: string
  task: string
  crew: string
  supervisor: string
  hazards: HazardCategory[]
  likelihood: number
  severity: number
  residualLikelihood: number
  residualSeverity: number
  controls: string
  ppe: string
  shift: 'Day' | 'Evening' | 'Night'
  weather: string
  notes: string
  confidence?: number
}

export interface ExtractedIncident {
  date: string
  time: string
  location: string
  type: IncidentType
  severity: number
  description: string
  rootCause: string
  immediateActions: string
  correctiveActions: string
  status: 'Open' | 'Under Investigation' | 'Corrective Actions' | 'Closed'
  reportedBy: string
  injuredParty: string
  openActions: number
  confidence?: number
}

export async function getExtractStatus(): Promise<{
  configured: boolean
  model?: string
  provider?: string
}> {
  try {
    const res = await fetch('/api/extract/status')
    if (!res.ok) return { configured: false }
    return (await res.json()) as { configured: boolean; model?: string; provider?: string }
  } catch {
    return { configured: false }
  }
}

/**
 * Run AI extraction for one uploaded field document.
 * Prefers local text extraction; falls back to image/PDF base64 for the model.
 */
export async function extractWithAI(
  kind: ExtractKind,
  file: File
): Promise<{ record: ExtractedFLHA | ExtractedIncident; model: string; confidence?: number }> {
  const text = await extractLocalText(file)
  const payload: Record<string, unknown> = {
    kind,
    fileName: file.name,
  }

  if (text.trim()) {
    payload.text = text
  }

  if (isImageFile(file)) {
    payload.imageBase64 = await readFileAsDataUrl(file)
    payload.mimeType = file.type || 'image/jpeg'
  } else if (isPdfFile(file) && !text.trim()) {
    payload.fileBase64 = await readFileAsBase64(file)
    payload.mimeType = 'application/pdf'
  } else if (!text.trim()) {
    // Unknown binary (xlsx, doc) — send base64 and hope model + filename help
    payload.fileBase64 = await readFileAsBase64(file)
    payload.mimeType = file.type || 'application/octet-stream'
  }

  const res = await fetch('/api/extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  const data = (await res.json()) as {
    ok?: boolean
    error?: string
    record?: ExtractedFLHA | ExtractedIncident
    model?: string
  }

  if (!res.ok || !data.ok || !data.record) {
    throw new Error(data.error || `Extraction failed (${res.status})`)
  }

  return {
    record: data.record,
    model: data.model || 'grok-4.5',
    confidence: (data.record as { confidence?: number }).confidence,
  }
}
