import { AuthProvider, useAuth } from '@/context/AuthContext'
import { DataProvider } from '@/context/DataContext'
import { ThemeProvider } from '@/context/ThemeContext'
import { MarketingPage } from '@/pages/MarketingPage'
import { AppShell } from '@/pages/AppShell'
import { PasswordRecoveryModal } from '@/components/auth/AuthModals'
import { Toaster } from 'sonner'

function Root() {
  const { isAuthenticated, ready, passwordRecovery } = useAuth()
  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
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
 * Auth: Supabase when configured · AI: SpaceXAI (server)
 * New accounts: Trial/Starter (simulated AI) · platform admin: enterprise + real AI
 */
export default function App() {
  return (
    <ThemeProvider>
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
    </ThemeProvider>
  )
}
