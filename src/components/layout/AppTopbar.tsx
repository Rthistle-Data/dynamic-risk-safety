import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  ClipboardCheck,
  HardHat,
  Menu,
  Moon,
  Search,
  ShieldAlert,
  Sun,
  Upload,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useData } from '@/context/DataContext'
import { useTheme } from '@/context/ThemeContext'
import { Badge } from '@/components/ui/Badge'
import type { ActivityItem, AppView } from '@/types'
import { cn, formatDate } from '@/lib/utils'
import { planLabel } from '@/lib/plans'

const TITLES: Record<AppView, string> = {
  overview: 'Overview',
  predictive: 'Predictive Safety Dashboard',
  'field-safety': 'Field Safety Hub',
  tailgates: 'Tailgates',
  inspections: 'HSE Field Inspections',
  'field-forms': 'Field Forms',
  library: 'Document Library',
  upload: 'Upload Center',
  'flha-log': 'FLHA Log',
  incidents: 'Incident Reports',
  crews: 'Crews',
  analytics: 'Analytics & Insights',
  reports: 'Reports & Exports',
  settings: 'Settings',
  pricing: 'Pricing',
}

const SEEN_KEY = 'drs_notifications_seen'

type Notif = {
  id: string
  title: string
  detail?: string
  timestamp: string
  type: ActivityItem['type'] | 'alert'
  view?: AppView
  priority?: 'normal' | 'high' | 'critical'
}

function loadSeen(): Set<string> {
  try {
    const raw = localStorage.getItem(SEEN_KEY)
    return new Set(raw ? (JSON.parse(raw) as string[]) : [])
  } catch {
    return new Set()
  }
}

function saveSeen(ids: Set<string>) {
  localStorage.setItem(SEEN_KEY, JSON.stringify([...ids].slice(-200)))
}

function iconFor(type: Notif['type']) {
  switch (type) {
    case 'incident':
      return ShieldAlert
    case 'flha':
      return HardHat
    case 'inspection':
      return ClipboardCheck
    case 'upload':
      return Upload
    case 'alert':
      return AlertTriangle
    default:
      return Bell
  }
}

function viewForActivity(a: ActivityItem): AppView | undefined {
  switch (a.type) {
    case 'incident':
      return 'incidents'
    case 'flha':
      return 'flha-log'
    case 'inspection':
      return 'inspections'
    case 'tailgate':
      return 'field-safety'
    case 'upload':
      return 'upload'
    case 'action':
      return 'incidents'
    default:
      return 'overview'
  }
}

export function AppTopbar({
  view,
  onMenu,
  onPricing,
  onNavigate,
}: {
  view: AppView
  onMenu: () => void
  onPricing: () => void
  onNavigate?: (v: AppView) => void
}) {
  const { user, logout } = useAuth()
  const { activity, incidents, inspections, feedback, insights } = useData()
  const { isDark, toggleTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const [seen, setSeen] = useState<Set<string>>(() => loadSeen())
  const panelRef = useRef<HTMLDivElement>(null)

  const notifications = useMemo(() => {
    const list: Notif[] = []

    // System activity feed
    for (const a of activity.slice(0, 20)) {
      list.push({
        id: a.id,
        title: a.message,
        detail: a.meta,
        timestamp: a.timestamp,
        type: a.type,
        view: viewForActivity(a),
        priority: a.type === 'incident' ? 'high' : 'normal',
      })
    }

    // Open / under investigation incidents (leading indicator alerts)
    for (const inc of incidents.filter((i) => i.status === 'Open' || i.status === 'Under Investigation').slice(0, 5)) {
      list.push({
        id: `alert-inc-${inc.id}`,
        title: `${inc.type} needs attention`,
        detail: `${String(inc.location).split('—')[0].trim()} · severity ${inc.severity}`,
        timestamp: inc.updatedAt || inc.createdAt,
        type: 'incident',
        view: 'incidents',
        priority: inc.severity >= 4 ? 'critical' : 'high',
      })
    }

    // Overdue inspections
    for (const insp of inspections.filter((i) => i.status === 'Overdue').slice(0, 5)) {
      list.push({
        id: `alert-insp-${insp.id}`,
        title: `Overdue: ${insp.title}`,
        detail: String(insp.location).split('—')[0].trim(),
        timestamp: insp.dueDate,
        type: 'inspection',
        view: 'inspections',
        priority: 'critical',
      })
    }

    // Active coaching / feedback
    for (const fb of feedback.filter((f) => f.status === 'Active').slice(0, 4)) {
      list.push({
        id: `alert-fb-${fb.id}`,
        title: fb.title,
        detail: fb.type,
        timestamp: fb.createdAt,
        type: 'alert',
        view: 'predictive',
        priority: fb.priority === 'critical' || fb.priority === 'high' ? 'high' : 'normal',
      })
    }

    // Critical insights
    for (const ins of insights.filter((i) => i.type === 'critical' || i.type === 'warning').slice(0, 3)) {
      list.push({
        id: `alert-ins-${ins.id}`,
        title: ins.title,
        detail: ins.recommendation,
        timestamp: new Date().toISOString(),
        type: 'alert',
        view: 'analytics',
        priority: ins.type === 'critical' ? 'critical' : 'high',
      })
    }

    // Dedupe by id, sort newest first
    const map = new Map<string, Notif>()
    for (const n of list) map.set(n.id, n)
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )
  }, [activity, incidents, inspections, feedback, insights])

  const unread = useMemo(
    () => notifications.filter((n) => !seen.has(n.id)),
    [notifications, seen]
  )
  const unreadCount = unread.length

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const markAllRead = () => {
    const next = new Set(seen)
    notifications.forEach((n) => next.add(n.id))
    setSeen(next)
    saveSeen(next)
  }

  const markRead = (id: string) => {
    const next = new Set(seen)
    next.add(id)
    setSeen(next)
    saveSeen(next)
  }

  const openItem = (n: Notif) => {
    markRead(n.id)
    if (n.view && onNavigate) onNavigate(n.view)
    setOpen(false)
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90 sm:px-6">
      <button
        type="button"
        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
        onClick={onMenu}
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="min-w-0 flex-1">
        <h1 className="truncate text-base font-bold text-navy-900 dark:text-white sm:text-lg">
          {TITLES[view]}
        </h1>
        <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
          {user?.company} · {user?.role}
        </p>
      </div>

      <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-400 dark:border-slate-700 dark:bg-slate-900 md:flex">
        <Search className="h-4 w-4" />
        <span className="text-xs">Search records…</span>
      </div>

      <button
        type="button"
        onClick={toggleTheme}
        className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-navy-900 dark:hover:bg-slate-800 dark:hover:text-white"
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      </button>

      <div className="relative" ref={panelRef}>
        <button
          type="button"
          className={cn(
            'relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-navy-900',
            open && 'bg-slate-100 text-navy-900'
          )}
          aria-label={
            unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'
          }
          aria-expanded={open}
          aria-haspopup="true"
          onClick={() => setOpen((v) => !v)}
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          ) : null}
        </button>

        {open && (
          <div
            role="dialog"
            aria-label="Notifications"
            className="absolute right-0 z-50 mt-2 w-[min(100vw-2rem,22rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-navy-900/10 sm:w-96"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <div>
                <p className="text-sm font-bold text-navy-900">Notifications</p>
                <p className="text-xs text-slate-500">
                  {unreadCount > 0
                    ? `${unreadCount} unread`
                    : notifications.length
                      ? 'You are caught up'
                      : 'No alerts yet'}
                </p>
              </div>
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </button>
              )}
            </div>

            <div className="max-h-[min(70vh,28rem)] overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <Bell className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-medium text-navy-900">No notifications</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Load sample data or submit a form to see alerts here.
                  </p>
                  {onNavigate && (
                    <button
                      type="button"
                      className="mt-3 text-xs font-semibold text-teal-700 hover:underline"
                      onClick={() => {
                        setOpen(false)
                        onNavigate('upload')
                      }}
                    >
                      Go to Upload Center
                    </button>
                  )}
                </div>
              ) : (
                <ul className="divide-y divide-slate-50">
                  {notifications.slice(0, 25).map((n) => {
                    const Icon = iconFor(n.type)
                    const isUnread = !seen.has(n.id)
                    return (
                      <li key={n.id}>
                        <button
                          type="button"
                          onClick={() => openItem(n)}
                          className={cn(
                            'flex w-full gap-3 px-4 py-3 text-left transition hover:bg-slate-50',
                            isUnread && 'bg-teal-50/40'
                          )}
                        >
                          <div
                            className={cn(
                              'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
                              n.priority === 'critical'
                                ? 'bg-red-100 text-red-600'
                                : n.priority === 'high'
                                  ? 'bg-orange-100 text-orange-600'
                                  : n.type === 'flha'
                                    ? 'bg-teal-100 text-teal-700'
                                    : 'bg-slate-100 text-slate-600'
                            )}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start gap-2">
                              <p
                                className={cn(
                                  'text-sm text-navy-900',
                                  isUnread ? 'font-semibold' : 'font-medium'
                                )}
                              >
                                {n.title}
                              </p>
                              {isUnread && (
                                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500" />
                              )}
                            </div>
                            {n.detail && (
                              <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{n.detail}</p>
                            )}
                            <p className="mt-1 text-[10px] font-medium text-slate-400">
                              {formatDate(n.timestamp, {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                              {n.view ? ` · Open ${TITLES[n.view]}` : ''}
                            </p>
                          </div>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            {onNavigate && notifications.length > 0 && (
              <div className="border-t border-slate-100 p-2">
                <button
                  type="button"
                  className="w-full rounded-xl px-3 py-2 text-center text-xs font-semibold text-teal-700 hover:bg-teal-50"
                  onClick={() => {
                    setOpen(false)
                    onNavigate('overview')
                  }}
                >
                  View recent activity on Overview
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <button type="button" onClick={onPricing} className="hidden sm:block">
        <Badge variant="teal" className="cursor-pointer hover:bg-teal-100 dark:hover:bg-teal-900">
          {planLabel(user?.plan)}
        </Badge>
      </button>

      <div className="flex items-center gap-2 border-l border-slate-200 pl-3 dark:border-slate-700">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white dark:bg-teal-600">
          {user?.name
            ?.split(' ')
            .map((n) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase()}
        </div>
        <div className="hidden min-w-0 sm:block">
          <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">{user?.name}</p>
          <button
            type="button"
            onClick={logout}
            className="text-xs text-slate-500 hover:text-teal-600 dark:text-slate-400"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  )
}
