import { useEffect, useState } from 'react'
import { AppSidebar } from '@/components/layout/AppSidebar'
import { AppTopbar } from '@/components/layout/AppTopbar'
import { OverviewPage } from '@/pages/OverviewPage'
import { PredictiveDashboardPage } from '@/pages/PredictiveDashboardPage'
import { FieldSafetyPage } from '@/pages/FieldSafetyPage'
import { InspectionsPage } from '@/pages/InspectionsPage'
import { FieldFormsPage } from '@/pages/FieldFormsPage'
import { DocumentLibraryPage } from '@/pages/DocumentLibraryPage'
import { UploadCenterPage } from '@/pages/UploadCenterPage'
import { FLHALogPage } from '@/pages/FLHALogPage'
import { IncidentsPage } from '@/pages/IncidentsPage'
import { CrewsPage } from '@/pages/CrewsPage'
import { AnalyticsPage } from '@/pages/AnalyticsPage'
import { ReportsPage } from '@/pages/ReportsPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { PricingSection } from '@/pages/PricingSection'
import { CheckoutModal } from '@/components/checkout/CheckoutModal'
import { Button } from '@/components/ui/Button'
import { useData } from '@/context/DataContext'
import { STORAGE_KEYS } from '@/data/constants'
import type { AppView, PlanTier } from '@/types'
import { X } from 'lucide-react'

export function AppShell() {
  const [view, setView] = useState<AppView>('overview')
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [checkoutPlan, setCheckoutPlan] = useState<PlanTier | null>(null)
  const [showTour, setShowTour] = useState(() => !localStorage.getItem(STORAGE_KEYS.onboarding))
  const { loadSampleData } = useData()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [view])

  const dismissTour = () => {
    localStorage.setItem(STORAGE_KEYS.onboarding, '1')
    setShowTour(false)
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <AppSidebar
        view={view}
        onNavigate={setView}
        collapsed={collapsed}
        onToggle={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppTopbar
          view={view}
          onMenu={() => setMobileOpen(true)}
          onPricing={() => setView('pricing')}
          onNavigate={setView}
        />

        <main className="flex-1 p-4 sm:p-6">
          {showTour && (
            <div className="relative mb-6 overflow-hidden rounded-2xl border border-teal-200 bg-gradient-to-r from-navy-900 to-navy-800 p-5 text-white shadow-lg">
              <button
                type="button"
                onClick={dismissTour}
                className="absolute right-3 top-3 rounded-lg p-1 text-white/60 hover:bg-white/10 hover:text-white"
                aria-label="Dismiss"
              >
                <X className="h-4 w-4" />
              </button>
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-400">Quick start</p>
              <h2 className="mt-1 text-lg font-bold">Three steps to a demo-ready workspace</h2>
              <ol className="mt-3 space-y-1.5 text-sm text-slate-300">
                <li>1. Load sample data (FLHAs, incidents, inspections, coaching prompts).</li>
                <li>2. Open Field Safety Hub (tailgates) or Predictive Dashboard (risk drift).</li>
                <li>3. Explore Analytics heatmaps and generate a leadership PDF.</li>
              </ol>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={() => {
                    loadSampleData()
                    setView('predictive')
                    dismissTour()
                  }}
                >
                  Load sample & open Predictive
                </Button>
                <Button size="sm" variant="outline" className="border-white/20 bg-white/10 text-white hover:bg-white/20" onClick={dismissTour}>
                  Dismiss
                </Button>
              </div>
            </div>
          )}

          {view === 'overview' && <OverviewPage onNavigate={setView} />}
          {view === 'predictive' && <PredictiveDashboardPage onNavigate={setView} />}
          {view === 'field-safety' && <FieldSafetyPage onNavigate={setView} />}
          {view === 'inspections' && <InspectionsPage onLoadSample={loadSampleData} />}
          {view === 'field-forms' && <FieldFormsPage onNavigate={setView} />}
          {view === 'library' && <DocumentLibraryPage />}
          {view === 'upload' && <UploadCenterPage />}
          {view === 'flha-log' && <FLHALogPage onLoadSample={loadSampleData} />}
          {view === 'incidents' && <IncidentsPage onLoadSample={loadSampleData} />}
          {view === 'crews' && <CrewsPage />}
          {view === 'analytics' && <AnalyticsPage />}
          {view === 'reports' && <ReportsPage />}
          {view === 'settings' && (
            <SettingsPage
              onNavigate={setView}
              onCheckout={(plan) => setCheckoutPlan(plan)}
            />
          )}
          {view === 'pricing' && (
            <div className="-mx-4 -my-6 sm:-mx-6">
              <PricingSection
                onSubscribe={(plan) => {
                  if (plan === 'starter') return
                  if (plan === 'enterprise') {
                    setCheckoutPlan('enterprise')
                    return
                  }
                  setCheckoutPlan(plan)
                }}
              />
            </div>
          )}
        </main>
      </div>

      <CheckoutModal
        open={!!checkoutPlan}
        plan={checkoutPlan || 'professional'}
        onClose={() => setCheckoutPlan(null)}
      />
    </div>
  )
}
