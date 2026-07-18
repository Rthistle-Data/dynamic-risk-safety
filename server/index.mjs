/**
 * Production SPA server + AI extraction API (SpaceXAI / xAI).
 * XAI_API_KEY stays server-side — never exposed to the browser.
 */
import express from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'
import { extractDocument } from './extract.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = Number(process.env.PORT || 3000)
const isProd = process.env.NODE_ENV === 'production'

app.use(cors())
app.use(express.json({ limit: '25mb' }))

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.XAI_API_KEY),
    model: process.env.XAI_MODEL || 'grok-4.5',
  })
})

app.get('/api/extract/status', (_req, res) => {
  res.json({
    configured: Boolean(process.env.XAI_API_KEY),
    model: process.env.XAI_MODEL || 'grok-4.5',
    provider: 'SpaceXAI (xAI)',
  })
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

    res.json({ ok: true, ...result })
  } catch (err) {
    console.error('[extract]', err)
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Extraction failed',
    })
  }
})

// Serve built SPA in production
// Express 5 / path-to-regexp v8: no bare `*` routes — use middleware fallback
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
    `[drs-server] listening on :${PORT}  ai=${process.env.XAI_API_KEY ? 'on' : 'off'}  prod=${isProd}`
  )
})
