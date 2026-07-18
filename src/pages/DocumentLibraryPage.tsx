import { useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Link2,
  Search,
  Trash2,
  Upload,
} from 'lucide-react'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input, Select, Field } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { useData } from '@/context/DataContext'
import { useAuth } from '@/context/AuthContext'
import { canUseVolumeStorage, uploadFileToVolume } from '@/lib/fileStorage'
import {
  RESOURCE_DIRECTORY,
  TAILGATE_TOC_FILE,
  topicsBySection,
  type TailgateTopic,
} from '@/data/tailgateLibrary'
import type { LibraryDocCategory, LibraryDocument } from '@/types'
import { cn, formatDate } from '@/lib/utils'
import { toast } from 'sonner'

type Tab = 'toc' | 'tailgates' | 'manuals' | 'uploads' | 'resources'

type ViewerDoc = {
  title: string
  href: string
  dataUrl?: string
  docxHref?: string
  fileName?: string
}

function isPdfUrl(url: string) {
  return /\.pdf($|\?)/i.test(url) || url.startsWith('data:application/pdf')
}

/** Open in-app when PDF; otherwise new tab (Word still available as secondary download). */
function preferInAppPdf(doc: ViewerDoc) {
  const url = doc.dataUrl || doc.href
  return isPdfUrl(url)
}

function fileSizeLabel(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

async function readAsDataUrl(file: File): Promise<string | undefined> {
  // Only store small files as data URLs to avoid localStorage bloat
  if (file.size > 1.5 * 1024 * 1024) return undefined
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => resolve(undefined)
    reader.readAsDataURL(file)
  })
}

export function DocumentLibraryPage() {
  const { documents, addDocument, removeDocument, addUpload } = useData()
  const { user } = useAuth()
  const [tab, setTab] = useState<Tab>('toc')
  const [q, setQ] = useState('')
  const [selectedTopic, setSelectedTopic] = useState<TailgateTopic | null>(null)
  const [viewer, setViewer] = useState<ViewerDoc | null>(null)
  const [uploadCategory, setUploadCategory] = useState<LibraryDocCategory>('Work Procedure')
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const folderInputRef = useRef<HTMLInputElement>(null)

  const openDoc = (doc: ViewerDoc) => {
    if (preferInAppPdf(doc)) {
      setViewer(doc)
      return
    }
    window.open(doc.dataUrl || doc.href, '_blank', 'noopener,noreferrer')
  }

  const sections = useMemo(() => topicsBySection(), [])

  const manuals = useMemo(
    () =>
      documents.filter(
        (d) => d.category === 'Safety Manual' || d.category === 'Work Procedure'
      ),
    [documents]
  )

  const uploads = useMemo(() => documents.filter((d) => d.source === 'upload'), [documents])

  const filteredUploads = useMemo(() => {
    if (!q) return uploads
    const s = q.toLowerCase()
    return uploads.filter(
      (d) =>
        d.title.toLowerCase().includes(s) ||
        d.fileName.toLowerCase().includes(s) ||
        d.category.toLowerCase().includes(s)
    )
  }, [uploads, q])

  const filteredManuals = useMemo(() => {
    if (!q) return manuals
    const s = q.toLowerCase()
    return manuals.filter(
      (d) => d.title.toLowerCase().includes(s) || d.fileName.toLowerCase().includes(s)
    )
  }, [manuals, q])

  const ingestFiles = async (files: FileList | File[], defaultCategory?: LibraryDocCategory) => {
    const list = Array.from(files)
    if (!list.length) return
    let n = 0
    let onVolume = 0
    for (const file of list) {
      if (!/\.(pdf|docx?|xlsx?|png|jpe?g|txt)$/i.test(file.name)) {
        toast.error(`Skipped unsupported file: ${file.name}`)
        continue
      }
      const cat =
        defaultCategory ||
        (file.name.toLowerCase().includes('tt-') || file.name.toLowerCase().includes('tailgate')
          ? 'Tailgate Topic'
          : file.name.toLowerCase().includes('manual')
            ? 'Safety Manual'
            : uploadCategory)

      let storageId: string | undefined
      let storageHref: string | undefined
      let storedOnVolume = false
      if (user && canUseVolumeStorage(user)) {
        try {
          const stored = await uploadFileToVolume(file, {
            user,
            category:
              cat === 'Safety Manual'
                ? 'Manual'
                : cat === 'Work Procedure'
                  ? 'Work Procedure'
                  : cat === 'Tailgate Topic'
                    ? 'Tailgate'
                    : 'Other',
          })
          storageId = stored.id
          storageHref = stored.href
          storedOnVolume = true
          onVolume++
        } catch (e) {
          toast.message(
            `${file.name}: volume save failed — ${e instanceof Error ? e.message : 'error'}`
          )
        }
      }

      const dataUrl = storedOnVolume ? undefined : await readAsDataUrl(file)
      const objectUrl = storedOnVolume ? storageHref! : URL.createObjectURL(file)

      addDocument({
        title: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
        fileName: file.name,
        category: cat,
        description: storedOnVolume
          ? `Stored on Railway volume by ${user?.name || 'user'}`
          : `Uploaded by ${user?.name || 'user'}`,
        href: storageHref || dataUrl || objectUrl,
        dataUrl,
        size: fileSizeLabel(file.size),
        uploadedBy: user?.name,
        source: 'upload',
        storageId,
        storedOnVolume,
      })
      addUpload({
        fileName: file.name,
        fileType: file.name.split('.').pop()?.toUpperCase() || 'FILE',
        category:
          cat === 'Safety Manual'
            ? 'Manual'
            : cat === 'Work Procedure'
              ? 'Work Procedure'
              : cat === 'Tailgate Topic'
                ? 'Tailgate'
                : 'Other',
        status: 'completed',
        recordsCreated: 1,
        size: fileSizeLabel(file.size),
        storageId,
        storageHref,
        storedOnVolume,
      })
      n++
    }
    if (n)
      toast.success(
        `Added ${n} document(s)${onVolume ? ` · ${onVolume} saved to Railway volume` : ''}`
      )
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'toc', label: 'Table of Contents' },
    { id: 'tailgates', label: 'Tailgate Topics' },
    { id: 'manuals', label: 'Manuals & Procedures' },
    { id: 'uploads', label: 'My Uploads' },
    { id: 'resources', label: 'External Resources' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-navy-900">Document Library</h2>
          <p className="text-sm text-slate-500">
            Tailgate topic library with clickable TOC, safety manuals, work procedures, and uploads.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              openDoc({
                href: TAILGATE_TOC_FILE.href,
                title: TAILGATE_TOC_FILE.title,
                docxHref: TAILGATE_TOC_FILE.docxHref,
                fileName: TAILGATE_TOC_FILE.fileName,
              })
            }
          >
            <FileText className="h-4 w-4" /> TOC (PDF)
          </Button>
          <Button size="sm" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4" /> Upload files
          </Button>
          <Button size="sm" variant="soft" onClick={() => folderInputRef.current?.click()}>
            <FolderOpen className="h-4 w-4" /> Upload folder
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.txt"
            className="hidden"
            onChange={(e) => {
              if (e.target.files) void ingestFiles(e.target.files)
              e.target.value = ''
            }}
          />
          <input
            ref={folderInputRef}
            type="file"
            // @ts-expect-error webkitdirectory is non-standard but widely supported
            webkitdirectory=""
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) void ingestFiles(e.target.files, 'Tailgate Topic')
              e.target.value = ''
            }}
          />
        </div>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          if (e.dataTransfer.files.length) void ingestFiles(e.dataTransfer.files)
        }}
        className={cn(
          'rounded-2xl border-2 border-dashed px-4 py-5 text-center transition',
          dragOver ? 'border-teal-500 bg-teal-50' : 'border-slate-200 bg-slate-50/60'
        )}
      >
        <p className="text-sm font-medium text-navy-900">
          Drop safety manuals, work procedures, or tailgate documents here
        </p>
        <div className="mx-auto mt-3 flex max-w-xs flex-col gap-2 sm:flex-row sm:items-center sm:justify-center">
          <Field label="Upload as">
            <Select
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value as LibraryDocCategory)}
              className="bg-white"
            >
              <option value="Work Procedure">Work Procedure</option>
              <option value="Safety Manual">Safety Manual</option>
              <option value="Tailgate Topic">Tailgate Topic</option>
              <option value="Form Template">Form Template</option>
              <option value="Other">Other</option>
            </Select>
          </Field>
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              'shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm',
              tab === t.id ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-500 hover:text-navy-800'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {(tab === 'manuals' || tab === 'uploads' || tab === 'tailgates') && (
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            className="pl-9"
            placeholder="Search documents…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      )}

      {/* ─── TOC ─── */}
      {tab === 'toc' && (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <Card>
            <CardHeader
              title="DRS Tailgate Topic Library"
              description="Part 1 — 46 topics. Click any title to read the PDF in your browser (no Word required)."
            />
            <CardContent className="space-y-6">
              {sections.map((sec) => (
                <div key={sec.number} id={`section-${sec.number}`}>
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-navy-900">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-navy-900 text-xs text-teal-400">
                      {sec.number}
                    </span>
                    Section {sec.number} — {sec.section}
                  </h3>
                  <ul className="divide-y divide-slate-50 rounded-xl border border-slate-100">
                    {sec.topics.map((t) => (
                      <li key={t.id}>
                        <a
                          href={t.href}
                          onClick={(e) => {
                            e.preventDefault()
                            setSelectedTopic(t)
                            openDoc({
                              title: `${t.code} — ${t.title}`,
                              href: t.href,
                              docxHref: t.docxHref,
                              fileName: t.fileName,
                            })
                          }}
                          className="flex items-start gap-3 px-3 py-2.5 transition hover:bg-teal-50/60"
                        >
                          <Link2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                          <span className="min-w-0 flex-1">
                            <span className="font-mono text-xs font-bold text-teal-700">{t.code}</span>
                            <span className="ml-2 text-sm font-semibold text-navy-900 underline-offset-2 hover:underline">
                              {t.title}
                            </span>
                            <span className="mt-0.5 block text-xs text-slate-500 line-clamp-1">
                              {t.summary}
                            </span>
                            <span className="mt-1 inline-flex items-center rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-red-700">
                              PDF
                            </span>
                          </span>
                          <ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Jump to section</p>
                <nav className="mt-3 space-y-1">
                  {sections.map((sec) => (
                    <a
                      key={sec.number}
                      href={`#section-${sec.number}`}
                      className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-navy-800 transition hover:bg-teal-50 hover:text-teal-800"
                    >
                      <span className="text-xs text-slate-400">{sec.number}.</span>
                      {sec.section}
                      <span className="ml-auto text-xs text-slate-400">{sec.topics.length}</span>
                    </a>
                  ))}
                </nav>
              </CardContent>
            </Card>
            {selectedTopic && (
              <Card>
                <CardContent className="p-5">
                  <Badge variant="teal">{selectedTopic.code}</Badge>
                  <h4 className="mt-2 font-bold text-navy-900">{selectedTopic.title}</h4>
                  <p className="mt-1 text-sm text-slate-500">{selectedTopic.summary}</p>
                  <p className="mt-2 text-xs text-slate-400">
                    Section {selectedTopic.sectionNumber} · {selectedTopic.deliveryMinutes} min delivery
                  </p>
                  <Button
                    className="mt-3 w-full"
                    size="sm"
                    onClick={() =>
                      openDoc({
                        title: `${selectedTopic.code} — ${selectedTopic.title}`,
                        href: selectedTopic.href,
                        docxHref: selectedTopic.docxHref,
                        fileName: selectedTopic.fileName,
                      })
                    }
                  >
                    <FileText className="h-4 w-4" /> Read PDF
                  </Button>
                  {selectedTopic.docxHref && (
                    <a
                      href={selectedTopic.docxHref}
                      download
                      className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50 hover:text-navy-800"
                    >
                      <Download className="h-3.5 w-3.5" /> Download Word (.docx)
                    </a>
                  )}
                </CardContent>
              </Card>
            )}
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  External resources
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Part 2 of the TOC — accredited regulators & associations.
                </p>
                <Button className="mt-3 w-full" size="sm" variant="outline" onClick={() => setTab('resources')}>
                  View resource directory
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* ─── Tailgate list ─── */}
      {tab === 'tailgates' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sections.flatMap((sec) =>
            sec.topics
              .filter(
                (t) =>
                  !q ||
                  t.title.toLowerCase().includes(q.toLowerCase()) ||
                  t.code.toLowerCase().includes(q.toLowerCase())
              )
              .map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() =>
                    openDoc({
                      title: `${t.code} — ${t.title}`,
                      href: t.href,
                      docxHref: t.docxHref,
                      fileName: t.fileName,
                    })
                  }
                  className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <Badge variant="outline">{t.code}</Badge>
                    <span className="rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-700">PDF</span>
                  </div>
                  <p className="font-semibold text-navy-900">{t.title}</p>
                  <p className="mt-1 text-xs text-slate-500 line-clamp-2">{t.summary}</p>
                  <p className="mt-2 text-[10px] font-medium text-teal-700">Tap to read in browser →</p>
                </button>
              ))
          )}
        </div>
      )}

      {/* ─── Manuals ─── */}
      {tab === 'manuals' && (
        <Card>
          <CardContent className="p-0">
            {filteredManuals.length === 0 ? (
              <p className="px-5 py-12 text-center text-sm text-slate-500">
                No manuals yet — upload a safety manual or work procedure above.
              </p>
            ) : (
              <ul className="divide-y divide-slate-50">
                {filteredManuals.map((d) => (
                  <DocRow
                    key={d.id}
                    doc={d}
                    onOpen={openDoc}
                    onRemove={d.source === 'upload' ? removeDocument : undefined}
                  />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {/* ─── Uploads ─── */}
      {tab === 'uploads' && (
        <Card>
          <CardContent className="p-0">
            {filteredUploads.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <BookOpen className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-3 text-sm text-slate-500">
                  Upload tailgate folders, work procedures, or manuals using the buttons above.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-50">
                {filteredUploads.map((d) => (
                  <DocRow key={d.id} doc={d} onOpen={openDoc} onRemove={removeDocument} />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {/* ─── External resources ─── */}
      {tab === 'resources' && (
        <Card>
          <CardHeader
            title="Accredited Safety Resource Directory"
            description="Government agencies, industry associations, and standards bodies — links open in a new tab."
          />
          <CardContent className="space-y-3">
            {RESOURCE_DIRECTORY.map((r) => (
              <a
                key={r.id}
                href={r.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 rounded-xl border border-slate-100 p-4 transition hover:border-teal-300 hover:bg-teal-50/40"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-teal-400">
                  <ExternalLink className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-navy-900">{r.name}</p>
                  <p className="text-xs font-medium text-teal-700">{r.region}</p>
                  <p className="mt-1 text-sm text-slate-500">{r.bestFor}</p>
                  {r.note && <p className="mt-1 text-xs text-slate-400">{r.note}</p>}
                  <p className="mt-1 truncate text-xs text-teal-600 underline">{r.href}</p>
                </div>
              </a>
            ))}
          </CardContent>
        </Card>
      )}

      {/* In-app PDF reader — works on PC and phone without Microsoft Word */}
      <Modal
        open={!!viewer}
        onClose={() => setViewer(null)}
        title={viewer?.title}
        description="Browser-readable PDF · no Word required"
        size="full"
      >
        {viewer && (
          <div className="flex h-[min(78vh,820px)] flex-col">
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-2">
              <Button
                size="sm"
                variant="soft"
                onClick={() => window.open(viewer.dataUrl || viewer.href, '_blank', 'noopener,noreferrer')}
              >
                <ExternalLink className="h-3.5 w-3.5" /> Open in new tab
              </Button>
              <a
                href={viewer.dataUrl || viewer.href}
                download={viewer.fileName}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-navy-900 shadow-sm hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" /> Download PDF
              </a>
              {viewer.docxHref && (
                <a
                  href={viewer.docxHref}
                  download
                  className="inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-slate-500 hover:bg-slate-50 hover:text-navy-800"
                >
                  Word (.docx)
                </a>
              )}
            </div>
            <iframe
              title={viewer.title}
              src={viewer.dataUrl || viewer.href}
              className="min-h-0 w-full flex-1 bg-slate-100"
            />
          </div>
        )}
      </Modal>
    </div>
  )
}

function DocRow({
  doc,
  onOpen,
  onRemove,
}: {
  doc: LibraryDocument
  onOpen: (doc: ViewerDoc) => void
  onRemove?: (id: string) => void
}) {
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
        <FileText className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-navy-900">{doc.title}</p>
        <p className="text-xs text-slate-500">
          {doc.fileName}
          {doc.size ? ` · ${doc.size}` : ''}
          {' · '}
          {formatDate(doc.uploadedAt, { month: 'short', day: 'numeric', year: 'numeric' })}
        </p>
      </div>
      <Badge variant="outline">{doc.category}</Badge>
      {/\.pdf$/i.test(doc.fileName) && (
        <span className="rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-700">PDF</span>
      )}
      <Button
        size="sm"
        variant="soft"
        onClick={() =>
          onOpen({
            title: doc.title,
            href: doc.href,
            dataUrl: doc.dataUrl,
            fileName: doc.fileName,
          })
        }
      >
        <FileText className="h-3.5 w-3.5" /> {/\.pdf$/i.test(doc.fileName) ? 'Read PDF' : 'Open'}
      </Button>
      {onRemove && (
        <Button size="sm" variant="ghost" onClick={() => onRemove(doc.id)} aria-label="Remove">
          <Trash2 className="h-3.5 w-3.5 text-slate-400" />
        </Button>
      )}
    </li>
  )
}
