/**
 * Production SPA server + AI extraction + volume file storage.
 * XAI_API_KEY stays server-side. Files for Pro/Enterprise land on STORAGE_PATH.
 */
import express from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'
import { extractDocument } from './extract.mjs'
import {
  canPersistToVolume,
  getStorageRoot,
  listFiles,
  readFileBuffer,
  saveFileToVolume,
  storageStatus,
} from './storage.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = Number(process.env.PORT || 3000)
const isProd = process.env.NODE_ENV === 'production'

app.use(cors())
app.use(express.json({ limit: '45mb' }))

app.get('/api/health', async (_req, res) => {
  const storage = await storageStatus()
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.XAI_API_KEY),
    model: process.env.XAI_MODEL || 'grok-4.5',
    storage,
  })
})

app.get('/api/extract/status', (_req, res) => {
  res.json({
    configured: Boolean(process.env.XAI_API_KEY),
    model: process.env.XAI_MODEL || 'grok-4.5',
    provider: 'SpaceXAI (xAI)',
  })
})

app.get('/api/storage/status', async (_req, res) => {
  const storage = await storageStatus()
  res.json({ ok: true, ...storage })
})

/** Persist upload to Railway volume (Professional / Enterprise only) */
app.post('/api/files/upload', async (req, res) => {
  try {
    const {
      fileName,
      mimeType,
      category,
      fileBase64,
      userId,
      userEmail,
      plan,
      company,
    } = req.body || {}

    if (!canPersistToVolume(plan, userEmail)) {
      return res.status(403).json({
        ok: false,
        error: 'Volume storage is available on Professional and Enterprise plans only',
      })
    }

    const record = await saveFileToVolume({
      fileName,
      mimeType,
      category,
      fileBase64,
      userId,
      userEmail,
      plan,
      company,
    })

    res.json({ ok: true, file: record })
  } catch (err) {
    console.error('[storage upload]', err)
    res.status(err.status || 500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Upload failed',
    })
  }
})

/** List stored files (filter by user when provided) */
app.get('/api/files', async (req, res) => {
  try {
    const files = await listFiles({
      userId: req.query.userId ? String(req.query.userId) : undefined,
      userEmail: req.query.userEmail ? String(req.query.userEmail) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : 100,
    })
    res.json({ ok: true, files })
  } catch (err) {
    console.error('[storage list]', err)
    res.status(500).json({ ok: false, error: 'Failed to list files' })
  }
})

/** Download / open a stored file */
app.get('/api/files/:id', async (req, res) => {
  try {
    const hit = await readFileBuffer(req.params.id)
    if (!hit) return res.status(404).json({ ok: false, error: 'File not found' })
    const { record, buffer } = hit
    res.setHeader('Content-Type', record.mimeType || 'application/octet-stream')
    res.setHeader(
      'Content-Disposition',
      `${req.query.download === '1' ? 'attachment' : 'inline'}; filename="${encodeURIComponent(record.fileName)}"`
    )
    res.setHeader('Content-Length', String(buffer.length))
    res.setHeader('Cache-Control', 'private, max-age=3600')
    res.send(buffer)
  } catch (err) {
    console.error('[storage get]', err)
    res.status(500).json({ ok: false, error: 'Failed to read file' })
  }
})

app.post('/api/extract', async (req, res) => {
  if (!process.env.XAI_API_KEY) {
    return res.status(503).json({
      ok: false,
      error:
        'AI extraction is not configured. Set XAI_API_KEY on the server (see .env.example).',
    })
  }

  try {
    const { kind, fileName, text, imageBase64, mimeType, fileBase64 } = req.body || {}
    if (!kind || !['flha', 'incident'].includes(kind)) {
      return res.status(400).json({ ok: false, error: 'kind must be "flha" or "incident"' })
    }
    if (!fileName) {
      return res.status(400).json({ ok: false, error: 'fileName is required' })
    }
    if (!text && !imageBase64 && !fileBase64) {
      return res.status(400).json({
        ok: false,
        error: 'Provide text, imageBase64, or fileBase64 for extraction',
      })
    }

    const result = await extractDocument({
      kind,
      fileName,
      text,
      imageBase64,
      mimeType,
      fileBase64,
      apiKey: process.env.XAI_API_KEY,
      model: process.env.XAI_MODEL || 'grok-4.5',
    })

    // Optionally persist source document for Pro/Enterprise
    let storedFile = null
    const { plan, userId, userEmail, company, persist } = req.body || {}
    if (persist && fileBase64 && canPersistToVolume(plan, userEmail)) {
      try {
        storedFile = await saveFileToVolume({
          fileName,
          mimeType: mimeType || 'application/octet-stream',
          category: kind === 'flha' ? 'FLHA' : 'Incident',
          fileBase64,
          userId,
          userEmail,
          plan,
          company,
        })
      } catch (e) {
        console.warn('[extract] persist skipped', e.message)
      }
    }

    res.json({ ok: true, ...result, storedFile })
  } catch (err) {
    console.error('[extract]', err)
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Extraction failed',
    })
  }
})

// Serve built SPA in production
const distDir = path.join(__dirname, '..', 'dist')
if (isProd) {
  app.use(express.static(distDir))
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next()
    if (req.path.startsWith('/api')) return next()
    res.sendFile(path.join(distDir, 'index.html'), (err) => {
      if (err) next(err)
    })
  })
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(
    `[drs-server] :${PORT}  ai=${process.env.XAI_API_KEY ? 'on' : 'off'}  storage=${getStorageRoot()}  prod=${isProd}`
  )
})

