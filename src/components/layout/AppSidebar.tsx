import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileOutput,
  LayoutDashboard,
  Settings,
  ShieldAlert,
  Upload,
} from 'lucide-react'
import { Logo } from '@/components/Logo'
import { cn } from '@/lib/utils'
import type { AppView } from '@/types'

const NAV: { id: AppView; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'upload', label: 'Upload Center', icon: Upload },
  { id: 'flha-log', label: 'FLHA Log', icon: ClipboardList },
  { id: 'incidents', label: 'Incident Reports', icon: ShieldAlert },
  { id: 'analytics', label: 'Analytics & Insights', icon: BarChart3 },
  { id: 'reports', label: 'Reports & Exports', icon: FileOutput },
  { id: 'settings', label: 'Settings', icon: Settings },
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
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-navy-950/50 lg:hidden" onClick={onMobileClose} />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200/80 bg-white transition-all duration-300 lg:static lg:translate-x-0',
          collapsed ? 'w-[72px]' : 'w-64',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <div className={cn('flex h-16 items-center border-b border-slate-100 px-4', collapsed && 'justify-center px-2')}>
          <Logo showWordmark={!collapsed} size="sm" />
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV.map((item) => {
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
                    ? 'bg-navy-900 text-white shadow-md shadow-navy-900/15'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-navy-900',
                  collapsed && 'justify-center px-2'
                )}
                title={collapsed ? item.label : undefined}
              >
                <Icon className={cn('h-5 w-5 shrink-0', active ? 'text-teal-400' : 'text-slate-400')} />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed && item.id === 'analytics' && (
                  <span className="ml-auto rounded-md bg-teal-500/15 px-1.5 py-0.5 text-[10px] font-bold text-teal-600">
                    ★
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="border-t border-slate-100 p-3">
          <button
            type="button"
            onClick={onToggle}
            className="hidden w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-50 lg:flex"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <><ChevronLeft className="h-4 w-4" /> Collapse</>}
          </button>
        </div>
      </aside>
    </>
  )
}
