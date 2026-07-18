import { Bell, Menu, Search } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { Badge } from '@/components/ui/Badge'
import type { AppView } from '@/types'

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
  analytics: 'Analytics & Insights',
  reports: 'Reports & Exports',
  settings: 'Settings',
  pricing: 'Pricing',
}

export function AppTopbar({
  view,
  onMenu,
  onPricing,
}: {
  view: AppView
  onMenu: () => void
  onPricing: () => void
}) {
  const { user, logout } = useAuth()

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6">
      <button
        type="button"
        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
        onClick={onMenu}
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="min-w-0 flex-1">
        <h1 className="truncate text-base font-bold text-navy-900 sm:text-lg">{TITLES[view]}</h1>
        <p className="hidden text-xs text-slate-500 sm:block">
          {user?.company} · {user?.role}
        </p>
      </div>

      <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-400 md:flex">
        <Search className="h-4 w-4" />
        <span className="text-xs">Search records…</span>
      </div>

      <button type="button" className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Notifications">
        <Bell className="h-5 w-5" />
        <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-orange-500 ring-2 ring-white" />
      </button>

      <button type="button" onClick={onPricing} className="hidden sm:block">
        <Badge variant="teal" className="cursor-pointer capitalize hover:bg-teal-100">
          {user?.plan || 'starter'}
        </Badge>
      </button>

      <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">
          {user?.name
            ?.split(' ')
            .map((n) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase()}
        </div>
        <div className="hidden min-w-0 sm:block">
          <p className="truncate text-sm font-semibold text-navy-900">{user?.name}</p>
          <button type="button" onClick={logout} className="text-xs text-slate-500 hover:text-teal-600">
            Sign out
          </button>
        </div>
      </div>
    </header>
  )
}
