import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  FileUp,
  Flame,
  LineChart,
  Map,
  Shield,
  Sparkles,
  TrendingUp,
  Upload,
  Zap,
} from 'lucide-react'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { LoginModal, SignUpModal } from '@/components/auth/AuthModals'
import { PricingSection } from '@/pages/PricingSection'
import { cn } from '@/lib/utils'

const NAV = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'how-it-works', label: 'How it Works' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'resources', label: 'Resources' },
]

const FEATURES = [
  {
    icon: FileUp,
    title: 'FLHA & Incident Upload',
    desc: 'Drag-and-drop PDFs, images, CSV, or XLSX. Structured forms when you need precision.',
  },
  {
    icon: Map,
    title: 'Field Safety Hub',
    desc: 'Toughbook-ready tailgates, focus HSE inspections, and incident capture with online sync.',
  },
  {
    icon: ClipboardList,
    title: 'Focus HSE Inspections',
    desc: 'Excavation, LOTO, fall protection, critical path — with live progress and completion rates.',
  },
  {
    icon: TrendingUp,
    title: 'Predictive Safety Dashboard',
    desc: 'Systemic risk drift, risk baseline gauge, coaching prompts, and safety maturity index.',
  },
  {
    icon: Flame,
    title: 'Interactive Risk Heatmap',
    desc: '5×5 Likelihood × Severity matrix with live counts and intensity scaling.',
  },
  {
    icon: Sparkles,
    title: 'Proactive Feedback Loop',
    desc: 'Field coaching prompts, toolbox talk targets, and critical path verification — auto-surfaced.',
  },
  {
    icon: BarChart3,
    title: 'Actionable Insights',
    desc: 'Rule-based recommendations that turn charts into next steps for field leaders.',
  },
  {
    icon: Zap,
    title: 'Field Forms Library',
    desc: 'FLHA, JSA, permits, checklists, and observation cards in one digital library.',
  },
]

const STEPS = [
  { n: '01', title: 'Capture', desc: 'Upload FLHAs and incident reports from the field or office.' },
  { n: '02', title: 'Compile', desc: 'System normalizes hazards, risk scores, locations, and dates.' },
  { n: '03', title: 'Visualize', desc: 'Heatmaps, trends, and distributions update live across the app.' },
  { n: '04', title: 'Act', desc: 'Insights surface priorities — coaching topics, inspections, controls.' },
]

const TESTIMONIALS = [
  {
    quote:
      'We finally see which spreads are drifting on residual risk — not after an incident, but from the FLHAs themselves.',
    name: 'Marcus Hale',
    role: 'HSE Director, Midstream Construction',
  },
  {
    quote:
      'The heatmap alone paid for the pilot. Leadership can understand 200 assessments in ten seconds.',
    name: 'Priya Nair',
    role: 'Safety Lead, Energy Infrastructure',
  },
  {
    quote:
      'Upload → insights is the loop we needed. Our evening lighting issues showed up before the second first-aid.',
    name: 'Derek Vogel',
    role: 'Project Superintendent',
  },
]

export function MarketingPage() {
  const [loginOpen, setLoginOpen] = useState(false)
  const [signUpOpen, setSignUpOpen] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
    setMobileNav(false)
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/85 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => scrollTo(n.id)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-navy-900"
              >
                {n.label}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex" onClick={() => setLoginOpen(true)}>
              Login
            </Button>
            <Button size="sm" onClick={() => setSignUpOpen(true)}>
              Sign Up
            </Button>
            <button
              type="button"
              className="rounded-lg p-2 text-slate-600 md:hidden"
              onClick={() => setMobileNav((v) => !v)}
              aria-label="Menu"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
        {mobileNav && (
          <div className="border-t border-slate-100 bg-white px-4 py-3 md:hidden">
            {NAV.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => scrollTo(n.id)}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {n.label}
              </button>
            ))}
            <Button variant="outline" className="mt-2 w-full" onClick={() => setLoginOpen(true)}>
              Login
            </Button>
          </div>
        )}
      </header>

      {/* Hero */}
      <section id="home" className="hero-mesh relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:items-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
              <Shield className="h-3.5 w-3.5" />
              Field-level data → proactive intelligence
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-navy-900 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
              Turn FLHAs & incidents into{' '}
              <span className="bg-gradient-to-r from-navy-800 via-teal-600 to-teal-500 bg-clip-text text-transparent">
                safety foresight
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
              Dynamic Risk Safety compiles Field Level Hazard Assessments and accident reports into live heatmaps,
              trend detection, and actionable insights — so crews act before risk becomes reality.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" onClick={() => setSignUpOpen(true)}>
                Start Free <ArrowRight className="h-4 w-4" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => setLoginOpen(true)}>
                Explore Live Demo
              </Button>
            </div>
            <p className="mt-4 text-xs text-slate-500">
              Demo login: admin@dynamicrisksafety.com · AdminPass123!
            </p>
          </motion.div>

          {/* Hero visual card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="relative"
          >
            <div className="dark-panel relative overflow-hidden rounded-3xl p-5 shadow-2xl shadow-navy-900/30 ring-1 ring-white/10 sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-teal-400" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Predictive Safety Dashboard
                  </span>
                </div>
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-medium text-teal-300">LIVE</span>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {[
                  { label: 'FLHAs', value: '128', delta: '+12%' },
                  { label: 'Incidents', value: '14', delta: '−8%' },
                  { label: 'Avg Risk', value: '9.4', delta: '−1.2' },
                ].map((k) => (
                  <div key={k.label} className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-300">{k.label}</p>
                    <p className="mt-1 text-xl font-bold text-white">{k.value}</p>
                    <p className="text-[10px] font-semibold text-teal-400">{k.delta}</p>
                  </div>
                ))}
              </div>
              {/* Mini heatmap mock */}
              <div className="mt-4 rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Risk matrix</p>
                <div className="grid grid-cols-5 gap-1">
                  {Array.from({ length: 25 }, (_, i) => {
                    const row = Math.floor(i / 5)
                    const col = i % 5
                    const score = (5 - row) * (col + 1)
                    let bg = 'bg-emerald-500/40'
                    if (score > 15) bg = 'bg-red-500/70'
                    else if (score > 9) bg = 'bg-orange-500/60'
                    else if (score > 4) bg = 'bg-amber-400/50'
                    return <div key={i} className={cn('aspect-square rounded-sm', bg)} />
                  })}
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-orange-500/15 px-3 py-2 text-xs text-orange-200 ring-1 ring-orange-400/20">
                <TrendingUp className="h-3.5 w-3.5" />
                Insight: Evening lighting hazards up 40% on East Corridor
              </div>
            </div>
            <div className="absolute -bottom-4 -left-4 hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-lg sm:block">
              <div className="flex items-center gap-2">
                <Upload className="h-4 w-4 text-teal-600" />
                <div>
                  <p className="text-xs font-semibold text-navy-900">12 FLHAs compiled</p>
                  <p className="text-[10px] text-slate-500">just now</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Trust bar */}
      <section className="border-y border-slate-100 bg-slate-50/80">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-10 gap-y-3 px-4 py-6 text-xs font-semibold uppercase tracking-wider text-slate-400 sm:px-6">
          <span>Pipeline construction</span>
          <span className="hidden h-1 w-1 rounded-full bg-slate-300 sm:block" />
          <span>Energy infrastructure</span>
          <span className="hidden h-1 w-1 rounded-full bg-slate-300 sm:block" />
          <span>Industrial contractors</span>
          <span className="hidden h-1 w-1 rounded-full bg-slate-300 sm:block" />
          <span>Owner-operators</span>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-teal-600">Features</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
            Built for how field safety actually works
          </h2>
          <p className="mt-3 text-slate-600">
            From Toughbook uploads to executive heatmaps — one platform that closes the loop.
          </p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.04 }}
            >
              <Card className="h-full transition hover:-translate-y-0.5 hover:shadow-md">
                <CardContent className="p-5">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600 ring-1 ring-teal-600/10">
                    <f.icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-navy-900">{f.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{f.desc}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="bg-navy-900 py-20 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-teal-400">How it works</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Four steps to proactive safety</h2>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <div key={s.n} className="relative rounded-2xl border border-white/10 bg-white/5 p-5">
                <span className="text-3xl font-extrabold text-teal-500/40">{s.n}</span>
                <h3 className="mt-2 text-lg font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Social proof */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-teal-600">Trusted in the field</p>
          <h2 className="mt-2 text-3xl font-bold text-navy-900">What safety leaders say</h2>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <Card key={t.name} className="h-full">
              <CardContent className="flex h-full flex-col p-6">
                <p className="flex-1 text-sm leading-relaxed text-slate-600">&ldquo;{t.quote}&rdquo;</p>
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <p className="text-sm font-semibold text-navy-900">{t.name}</p>
                  <p className="text-xs text-slate-500">{t.role}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <div id="pricing">
        <PricingSection
          onSubscribe={(plan) => {
            if (plan === 'starter') setSignUpOpen(true)
            else setLoginOpen(true)
          }}
          showCheckoutHint
        />
      </div>

      {/* Resources */}
      <section id="resources" className="border-t border-slate-100 bg-slate-50 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl font-bold text-navy-900">Resources</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              { title: 'FLHA best practices', desc: 'How leading contractors structure field assessments for analytics.' },
              { title: 'Risk matrix guide', desc: 'Likelihood × severity scoring that drives meaningful heatmaps.' },
              { title: 'Incident learning loop', desc: 'From near miss to corrective action without losing signal.' },
            ].map((r) => (
              <Card key={r.title}>
                <CardContent className="p-5">
                  <h3 className="font-semibold text-navy-900">{r.title}</h3>
                  <p className="mt-1 text-sm text-slate-500">{r.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl brand-gradient px-8 py-12 text-center shadow-xl sm:px-12">
          <div className="relative z-10">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">Ready to see risk before it arrives?</h2>
            <p className="mx-auto mt-3 max-w-lg text-slate-300">
              Start free, load sample industrial data, and explore heatmaps and insights in under two minutes.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button size="lg" onClick={() => setSignUpOpen(true)}>
                Start Free
              </Button>
              <Button size="lg" variant="outline" className="border-white/20 bg-white/10 text-white hover:bg-white/20" onClick={() => setLoginOpen(true)}>
                Explore Live Demo
              </Button>
            </div>
          </div>
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-teal-500/20 blur-3xl" />
        </div>
      </section>

      <footer className="border-t border-slate-200 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <Logo size="sm" />
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" /> SOC2-ready architecture
            </span>
            <span>© {new Date().getFullYear()} Dynamic Risk Safety</span>
          </div>
        </div>
      </footer>

      <LoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onSwitchToSignUp={() => {
          setLoginOpen(false)
          setSignUpOpen(true)
        }}
      />
      <SignUpModal
        open={signUpOpen}
        onClose={() => setSignUpOpen(false)}
        onSwitchToLogin={() => {
          setSignUpOpen(false)
          setLoginOpen(true)
        }}
      />
    </div>
  )
}
