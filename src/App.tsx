import { AuthProvider, useAuth } from '@/context/AuthContext'
import { DataProvider } from '@/context/DataContext'
import { MarketingPage } from '@/pages/MarketingPage'
import { AppShell } from '@/pages/AppShell'
import { PasswordRecoveryModal } from '@/components/auth/AuthModals'
import { Toaster } from 'sonner'

function Root() {
  const { isAuthenticated, ready, passwordRecovery } = useAuth()
  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading…
      </div>
    )
  }
  return (
    <>
      {isAuthenticated || passwordRecovery ? <AppShell /> : <MarketingPage />}
      <PasswordRecoveryModal />
    </>
  )
}

/**
 * Dynamic Risk Safety — SPA entry
 *
 * PRODUCTION NOTES:
 * - Auth: Supabase Auth / Firebase Auth / Auth0
 * - Data: Postgres (Supabase) with RLS; realtime subscriptions for multi-user
 * - Files: S3 / Supabase Storage + virus scan
 * - AI extraction: document pipeline (OCR + structured LLM extract)
 * - Billing: Stripe Checkout + Customer Portal + webhooks
 */
export default function App() {
  return (
    <AuthProvider>
      <DataProvider>
        <Root />
        <Toaster
          position="top-right"
          toastOptions={{
            className: 'font-sans',
            style: { borderRadius: 12 },
          }}
          richColors
          closeButton
        />
      </DataProvider>
    </AuthProvider>
  )
}
