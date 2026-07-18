import type { PlanTier, User } from '@/types'
import { canUseRealAI } from '@/lib/plans'
import { readFileAsBase64 } from '@/lib/documentText'

export interface StoredFileMeta {
  id: string
  fileName: string
  mimeType: string
  category: string
  size: number
  href: string
  userId?: string | null
  userEmail?: string | null
  createdAt: string
}

/** Pro / Enterprise (and platform admin) get durable volume storage */
export function canUseVolumeStorage(user: User | null | undefined): boolean {
  return canUseRealAI(user)
}

export async function getStorageStatus(): Promise<{
  writable: boolean
  root?: string
  fileCount?: number
  volumeHint?: string
}> {
  try {
    const res = await fetch('/api/storage/status')
    if (!res.ok) return { writable: false }
    return (await res.json()) as {
      writable: boolean
      root?: string
      fileCount?: number
      volumeHint?: string
    }
  } catch {
    return { writable: false }
  }
}

/**
 * Upload a File to the server volume (Railway /data/uploads).
 * Returns server metadata with href `/api/files/:id`.
 */
export async function uploadFileToVolume(
  file: File,
  opts: {
    user: User
    category: string
  }
): Promise<StoredFileMeta> {
  if (!canUseVolumeStorage(opts.user)) {
    throw new Error('Volume storage requires Professional or Enterprise')
  }

  const fileBase64 = await readFileAsBase64(file)
  const res = await fetch('/api/files/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      category: opts.category,
      fileBase64,
      userId: opts.user.id,
      userEmail: opts.user.email,
      plan: opts.user.plan as PlanTier,
      company: opts.user.company,
    }),
  })

  const data = (await res.json()) as {
    ok?: boolean
    error?: string
    file?: StoredFileMeta
  }

  if (!res.ok || !data.ok || !data.file) {
    throw new Error(data.error || `Storage upload failed (${res.status})`)
  }
  return data.file
}

export async function listVolumeFiles(user: User): Promise<StoredFileMeta[]> {
  const q = new URLSearchParams({
    userId: user.id,
    userEmail: user.email,
  })
  const res = await fetch(`/api/files?${q}`)
  if (!res.ok) return []
  const data = (await res.json()) as { files?: StoredFileMeta[] }
  return data.files || []
}
