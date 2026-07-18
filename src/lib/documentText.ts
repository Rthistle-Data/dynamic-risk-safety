/**
 * Client-side text extraction before sending documents to the AI extract API.
 * Keeps large binaries off the wire when plain text is available.
 */
import mammoth from 'mammoth'

export async function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsText(file)
  })
}

export async function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

export async function readFileAsBase64(file: File): Promise<string> {
  const dataUrl = await readFileAsDataUrl(file)
  return dataUrl.replace(/^data:[^;]+;base64,/, '')
}

/** Extract readable text from common field document types */
export async function extractLocalText(file: File): Promise<string> {
  const name = file.name.toLowerCase()

  if (/\.(csv|txt|md|json|log)$/i.test(name)) {
    return readFileAsText(file)
  }

  if (/\.(docx)$/i.test(name)) {
    const buf = await file.arrayBuffer()
    const result = await mammoth.extractRawText({ arrayBuffer: buf })
    return result.value || ''
  }

  if (/\.(doc)$/i.test(name)) {
    // Legacy .doc — send raw file to server (limited); try as binary text fallback
    return ''
  }

  if (/\.(xlsx?)$/i.test(name)) {
    // Spreadsheet binary — client cannot parse without heavy deps; server gets base64
    return ''
  }

  return ''
}

export function isImageFile(file: File) {
  return /^image\//i.test(file.type) || /\.(png|jpe?g|webp|gif)$/i.test(file.name)
}

export function isPdfFile(file: File) {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
}
