/**
 * SpaceXAI (xAI) document extraction for FLHA + incident forms.
 * Uses chat.completions + JSON schema structured output.
 */
import { PDFParse } from 'pdf-parse'

const HAZARDS = [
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

const INCIDENT_TYPES = [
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

const flhaSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    date: { type: 'string', description: 'ISO date YYYY-MM-DD if known, else empty string' },
    location: { type: 'string' },
    task: { type: 'string' },
    crew: { type: 'string' },
    supervisor: { type: 'string' },
    hazards: {
      type: 'array',
      items: { type: 'string', enum: HAZARDS },
      description: 'Hazard categories present in the document',
    },
    likelihood: { type: 'integer', minimum: 1, maximum: 5 },
    severity: { type: 'integer', minimum: 1, maximum: 5 },
    residualLikelihood: { type: 'integer', minimum: 1, maximum: 5 },
    residualSeverity: { type: 'integer', minimum: 1, maximum: 5 },
    controls: { type: 'string' },
    ppe: { type: 'string' },
    shift: { type: 'string', enum: ['Day', 'Evening', 'Night'] },
    weather: { type: 'string' },
    notes: { type: 'string' },
    confidence: { type: 'number', description: '0-1 extraction confidence' },
  },
  required: [
    'date',
    'location',
    'task',
    'crew',
    'supervisor',
    'hazards',
    'likelihood',
    'severity',
    'residualLikelihood',
    'residualSeverity',
    'controls',
    'ppe',
    'shift',
    'weather',
    'notes',
    'confidence',
  ],
}

const incidentSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    date: { type: 'string', description: 'ISO date YYYY-MM-DD if known, else empty string' },
    time: { type: 'string', description: 'HH:MM 24h if known' },
    location: { type: 'string' },
    type: { type: 'string', enum: INCIDENT_TYPES },
    severity: { type: 'integer', minimum: 1, maximum: 5 },
    description: { type: 'string' },
    rootCause: { type: 'string' },
    immediateActions: { type: 'string' },
    correctiveActions: { type: 'string' },
    status: {
      type: 'string',
      enum: ['Open', 'Under Investigation', 'Corrective Actions', 'Closed'],
    },
    reportedBy: { type: 'string' },
    injuredParty: { type: 'string' },
    openActions: { type: 'integer', minimum: 0, maximum: 20 },
    confidence: { type: 'number' },
  },
  required: [
    'date',
    'time',
    'location',
    'type',
    'severity',
    'description',
    'rootCause',
    'immediateActions',
    'correctiveActions',
    'status',
    'reportedBy',
    'injuredParty',
    'openActions',
    'confidence',
  ],
}

async function bufferFromBase64(b64) {
  const cleaned = String(b64).replace(/^data:[^;]+;base64,/, '')
  return Buffer.from(cleaned, 'base64')
}

async function extractPdfText(fileBase64) {
  const buf = await bufferFromBase64(fileBase64)
  try {
    // pdf-parse v2 API
    const parser = new PDFParse({ data: buf })
    const result = await parser.getText()
    const text = typeof result === 'string' ? result : result?.text || ''
    await parser.destroy?.()
    return text
  } catch {
    // fallback older api shape
    try {
      const pdfParse = (await import('pdf-parse')).default
      const data = await pdfParse(buf)
      return data.text || ''
    } catch (e) {
      console.warn('PDF text extract failed', e.message)
      return ''
    }
  }
}

function systemPrompt(kind) {
  if (kind === 'flha') {
    return `You are a construction HSE data extraction specialist for Dynamic Risk Safety.
Extract a Field Level Hazard Assessment (FLHA) / JSA / tailgate risk form into structured JSON.
Use only the allowed hazard enum values. Infer likelihood/severity 1-5 when risk matrices are present.
If a field is missing, use empty string, empty array, or reasonable defaults (likelihood/severity 3, residual one step lower when controls exist).
Prefer facts from the document over invention. Set confidence 0-1 based on how complete the source is.`
  }
  return `You are a construction HSE investigation specialist for Dynamic Risk Safety.
Extract an incident / near miss / investigation report into structured JSON.
Use only the allowed incident type enum values. Severity 1-5.
If missing, use empty strings and status Open, openActions 1. Set confidence 0-1.`
}

/**
 * @param {{ kind: 'flha'|'incident', fileName: string, text?: string, imageBase64?: string, mimeType?: string, fileBase64?: string, apiKey: string, model: string }} opts
 */
export async function extractDocument(opts) {
  let text = (opts.text || '').trim()
  const lower = (opts.fileName || '').toLowerCase()

  // Server-side PDF text when client sent raw file
  if (!text && opts.fileBase64 && lower.endsWith('.pdf')) {
    text = (await extractPdfText(opts.fileBase64)).trim()
  }

  const isImage =
    Boolean(opts.imageBase64) ||
    /\.(png|jpe?g|webp|gif)$/i.test(opts.fileName || '') ||
    (opts.mimeType || '').startsWith('image/')

  if (!text && !isImage && !opts.imageBase64) {
    // PDF with no extractable text — ask model with filename only is weak; try as binary note
    if (opts.fileBase64 && lower.endsWith('.pdf')) {
      throw new Error(
        'Could not read text from this PDF (may be scanned). Upload a photo/scan as PNG/JPG or a text-based PDF.'
      )
    }
    throw new Error('No extractable content found in file')
  }

  const schema = opts.kind === 'flha' ? flhaSchema : incidentSchema
  const schemaName = opts.kind === 'flha' ? 'flha_record' : 'incident_record'

  /** @type {Array<Record<string, unknown>>} */
  const userContent = []

  if (opts.imageBase64 || (isImage && opts.fileBase64)) {
    const raw = opts.imageBase64 || opts.fileBase64
    const dataUrl = String(raw).startsWith('data:')
      ? String(raw)
      : `data:${opts.mimeType || 'image/jpeg'};base64,${String(raw).replace(/^data:[^;]+;base64,/, '')}`
    userContent.push({
      type: 'image_url',
      image_url: { url: dataUrl, detail: 'high' },
    })
  }

  const textBlock = [
    `Document filename: ${opts.fileName}`,
    `Document type to extract: ${opts.kind === 'flha' ? 'FLHA / field hazard assessment' : 'Incident / investigation report'}`,
    text
      ? `--- DOCUMENT TEXT START ---\n${text.slice(0, 100_000)}\n--- DOCUMENT TEXT END ---`
      : 'No plain text available; extract from the attached image(s).',
  ].join('\n\n')

  userContent.push({ type: 'text', text: textBlock })

  const body = {
    model: opts.model,
    temperature: 0.1,
    messages: [
      { role: 'system', content: systemPrompt(opts.kind) },
      { role: 'user', content: userContent.length === 1 ? textBlock : userContent },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: {
        name: schemaName,
        schema,
        strict: true,
      },
    },
  }

  const resp = await fetch('https://api.x.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${opts.apiKey}`,
    },
    body: JSON.stringify(body),
  })

  if (!resp.ok) {
    const errText = await resp.text()
    let msg = `xAI API error ${resp.status}`
    try {
      const j = JSON.parse(errText)
      msg = j.error?.message || j.message || msg
    } catch {
      if (errText) msg = `${msg}: ${errText.slice(0, 300)}`
    }
    throw new Error(msg)
  }

  const data = await resp.json()
  const content = data.choices?.[0]?.message?.content
  if (!content) throw new Error('Empty model response')

  let parsed
  try {
    parsed = typeof content === 'string' ? JSON.parse(content) : content
  } catch {
    throw new Error('Model returned non-JSON content')
  }

  return {
    record: parsed,
    model: opts.model,
    usage: data.usage || null,
    fileName: opts.fileName,
  }
}
