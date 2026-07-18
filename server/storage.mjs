/**
 * Persistent file storage for Railway volume (or local ./data).
 * Mount volume at STORAGE_PATH (default /data/uploads in production).
 */
import fs from 'fs/promises'
import path from 'path'
import crypto from 'crypto'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const PLATFORM_ADMINS = new Set(['reganjamesthistle@gmail.com'])

export function canPersistToVolume(plan, email) {
  const e = (email || '').trim().toLowerCase()
  if (PLATFORM_ADMINS.has(e)) return true
  const p = (plan || '').toLowerCase()
  return p === 'professional' || p === 'enterprise'
}

export function getStorageRoot() {
  return (
    process.env.STORAGE_PATH ||
    (process.env.NODE_ENV === 'production'
      ? '/data/uploads'
      : path.join(__dirname, '..', 'data', 'uploads'))
  )
}

function metaPath(root) {
  return path.join(root, 'index.json')
}

async function ensureRoot(root) {
  await fs.mkdir(root, { recursive: true })
  await fs.mkdir(path.join(root, 'files'), { recursive: true })
  try {
    await fs.access(metaPath(root))
  } catch {
    await fs.writeFile(metaPath(root), JSON.stringify({ files: [] }, null, 2), 'utf8')
  }
}

async function readIndex(root) {
  await ensureRoot(root)
  try {
    const raw = await fs.readFile(metaPath(root), 'utf8')
    const data = JSON.parse(raw)
    return Array.isArray(data.files) ? data : { files: [] }
  } catch {
    return { files: [] }
  }
}

async function writeIndex(root, index) {
  await ensureRoot(root)
  await fs.writeFile(metaPath(root), JSON.stringify(index, null, 2), 'utf8')
}

function safeName(name) {
  return String(name || 'file')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .slice(0, 120)
}

/**
 * Persist a base64 file to the volume.
 * @returns metadata record with public URL path
 */
export async function saveFileToVolume({
  fileName,
  mimeType,
  category,
  fileBase64,
  userId,
  userEmail,
  plan,
  company,
}) {
  if (!canPersistToVolume(plan, userEmail)) {
    const err = new Error('Persistent storage requires Professional or Enterprise plan')
    err.status = 403
    throw err
  }
  if (!fileBase64) {
    const err = new Error('fileBase64 is required')
    err.status = 400
    throw err
  }

  const root = getStorageRoot()
  await ensureRoot(root)

  const id = crypto.randomUUID()
  const cleaned = String(fileBase64).replace(/^data:[^;]+;base64,/, '')
  const buf = Buffer.from(cleaned, 'base64')
  if (!buf.length) {
    const err = new Error('Empty file payload')
    err.status = 400
    throw err
  }
  // 40 MB cap
  if (buf.length > 40 * 1024 * 1024) {
    const err = new Error('File too large (max 40 MB)')
    err.status = 413
    throw err
  }

  const storedName = `${id}__${safeName(fileName)}`
  const diskPath = path.join(root, 'files', storedName)
  await fs.writeFile(diskPath, buf)

  const record = {
    id,
    fileName: path.basename(fileName || 'upload.bin'),
    storedName,
    mimeType: mimeType || 'application/octet-stream',
    category: category || 'Other',
    size: buf.length,
    userId: userId || null,
    userEmail: userEmail || null,
    plan: plan || null,
    company: company || null,
    href: `/api/files/${id}`,
    createdAt: new Date().toISOString(),
  }

  const index = await readIndex(root)
  index.files.unshift(record)
  // Keep last 5000 metadata rows
  index.files = index.files.slice(0, 5000)
  await writeIndex(root, index)

  return record
}

export async function getFileRecord(id) {
  const root = getStorageRoot()
  const index = await readIndex(root)
  return index.files.find((f) => f.id === id) || null
}

export async function readFileBuffer(id) {
  const root = getStorageRoot()
  const record = await getFileRecord(id)
  if (!record) return null
  const diskPath = path.join(root, 'files', record.storedName)
  try {
    const buffer = await fs.readFile(diskPath)
    return { record, buffer }
  } catch {
    return null
  }
}

export async function listFiles({ userId, userEmail, limit = 100 } = {}) {
  const root = getStorageRoot()
  const index = await readIndex(root)
  let files = index.files
  if (userId) files = files.filter((f) => f.userId === userId)
  else if (userEmail) {
    const e = userEmail.toLowerCase()
    files = files.filter((f) => (f.userEmail || '').toLowerCase() === e)
  }
  return files.slice(0, limit)
}

export async function storageStatus() {
  const root = getStorageRoot()
  let writable = false
  let fileCount = 0
  try {
    await ensureRoot(root)
    await fs.access(root)
    writable = true
    const index = await readIndex(root)
    fileCount = index.files.length
  } catch {
    writable = false
  }
  return {
    root,
    writable,
    fileCount,
    volumeHint:
      process.env.NODE_ENV === 'production'
        ? 'Mount a Railway volume at /data (STORAGE_PATH=/data/uploads)'
        : 'Local dev path under ./data/uploads',
  }
}
