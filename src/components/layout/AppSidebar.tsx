import {
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  FileOutput,
  FileText,
  HardHat,
  LayoutDashboard,
  Radar,
  Settings,
  ShieldAlert,
  Upload,
  Users,
} from 'lucide-react'
import { Logo } from '@/components/Logo'
import { cn } from '@/lib/utils'
import type { AppView } from '@/types'

type NavItem = { id: AppView; label: string; icon: typeof LayoutDashboard; star?: boolean }

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Intelligence',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'predictive', label: 'Predictive Dashboard', icon: Radar, star: true },
      { id: 'analytics', label: 'Analytics & Insights', icon: BarChart3, star: true },
    ],
  },
  {
    label: 'Field Inputs',
    items: [
      { id: 'field-safety', label: 'Field Safety Hub', icon: HardHat },
      { id: 'inspections', label: 'HSE Inspections', icon: ClipboardCheck },
      { id: 'field-forms', label: 'Field Forms', icon: FileText },
      { id: 'library', label: 'Document Library', icon: BookOpen },
      { id: 'upload', label: 'Upload Center', icon: Upload },
      { id: 'flha-log', label: 'FLHA Log', icon: ClipboardList },
      { id: 'incidents', label: 'Incident Reports', icon: ShieldAlert },
      { id: 'crews', label: 'Crews', icon: Users },
    ],
  },
  {
    label: 'System',
    items: [
      { id: 'reports', label: 'Reports & Exports', icon: FileOutput },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
]

export function AppSidebar({
  view,
  onNavigate,
  collapsed,
  onToggle,
  mobileOpen,
  onMobileClose,
}: {
  view: AppView
  onNavigate: (v: AppView) => void
  collapsed: boolean
  onToggle: () => void
  mobileOpen: boolean
  onMobileClose: () => void
}) {
  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-navy-950/50 lg:hidden" onClick={onMobileClose} />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200/80 bg-white transition-all duration-300 dark:border-slate-800 dark:bg-slate-950 lg:static lg:translate-x-0',
          collapsed ? 'w-[72px]' : 'w-64',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <div
          className={cn(
            'flex h-16 items-center border-b border-slate-100 px-4 dark:border-slate-800',
            collapsed && 'justify-center px-2'
          )}
        >
          <Logo showWordmark={!collapsed} size="sm" />
        </div>

        <nav className="flex-1 space-y-4 overflow-y-auto p-3">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {group.label}
                </p>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const active = view === item.id
                  const Icon = item.icon
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigate(item.id)
                        onMobileClose()
                      }}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                        active
                          ? 'bg-navy-900 text-white shadow-md shadow-navy-900/15 dark:bg-teal-600'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-navy-900 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white',
                        collapsed && 'justify-center px-2'
                      )}
                      title={collapsed ? item.label : undefined}
                    >
                      <Icon
                        className={cn(
                          'h-5 w-5 shrink-0',
                          active ? 'text-teal-400 dark:text-white' : 'text-slate-400'
                        )}
                      />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                      {!collapsed && item.star && (
                        <span className="ml-auto rounded-md bg-teal-500/15 px-1.5 py-0.5 text-[10px] font-bold text-teal-600 dark:text-teal-300">
                          ★
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-slate-100 p-3 dark:border-slate-800">
          <button
            type="button"
            onClick={onToggle}
            className="hidden w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-50 dark:hover:bg-slate-900 lg:flex"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" /> Collapse
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  )
}
