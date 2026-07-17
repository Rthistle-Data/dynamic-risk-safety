import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Input'
import { useAuth } from '@/context/AuthContext'
import type { PlanTier } from '@/types'
import { CheckCircle2, CreditCard, Lock } from 'lucide-react'
import { cn } from '@/lib/utils'

const PLAN_META: Record<PlanTier, { name: string; price: string }> = {
  starter: { name: 'Starter', price: '$0' },
  professional: { name: 'Professional', price: '$79/mo' },
  enterprise: { name: 'Enterprise', price: 'Custom' },
}

/**
 * Mock Stripe Checkout UI.
 * PRODUCTION: Replace with Stripe Checkout Sessions or Payment Element:
 *   const session = await stripe.checkout.sessions.create({ ... })
 *   window.location = session.url
 */
export function CheckoutModal({
  open,
  onClose,
  plan,
}: {
  open: boolean
  onClose: () => void
  plan: PlanTier
}) {
  const { upgradePlan, user } = useAuth()
  const [step, setStep] = useState<'form' | 'processing' | 'success'>('form')
  const [card, setCard] = useState({ number: '4242 4242 4242 4242', exp: '12/28', cvc: '123', name: user?.name || '' })

  const meta = PLAN_META[plan]

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault()
    setStep('processing')
    await new Promise((r) => setTimeout(r, 1600))
    // PRODUCTION: Create Stripe Checkout Session or confirm PaymentIntent here
    upgradePlan(plan)
    setStep('success')
  }

  const payLabel =
    plan === 'enterprise' ? 'Request Enterprise access' : plan === 'starter' ? 'Activate free plan' : `Pay ${meta.price}`

  const handleClose = () => {
    setStep('form')
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={step === 'success' ? undefined : 'Secure checkout'}
      description={step === 'success' ? undefined : `Subscribe to ${meta.name} · ${meta.price}`}
      size="md"
    >
      {step === 'success' ? (
        <div className="flex flex-col items-center px-6 py-12 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h2 className="text-xl font-bold text-navy-900">You&apos;re on {meta.name}!</h2>
          <p className="mt-2 max-w-sm text-sm text-slate-500">
            Mock payment succeeded. Your plan is upgraded and premium features are unlocked for this demo session.
          </p>
          <Button className="mt-6" onClick={handleClose}>
            Continue to app
          </Button>
        </div>
      ) : (
        <form onSubmit={handlePay} className="space-y-4 p-6">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-navy-900">{meta.name} plan</p>
              <p className="text-xs text-slate-500">Billed monthly · cancel anytime</p>
            </div>
            <p className="text-lg font-bold text-navy-900">{meta.price}</p>
          </div>

          <Field label="Cardholder name">
            <Input required value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} />
          </Field>
          <Field label="Card number">
            <div className="relative">
              <Input
                required
                value={card.number}
                onChange={(e) => setCard({ ...card, number: e.target.value })}
                className="pl-10"
              />
              <CreditCard className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Expiry">
              <Input required placeholder="MM/YY" value={card.exp} onChange={(e) => setCard({ ...card, exp: e.target.value })} />
            </Field>
            <Field label="CVC">
              <Input required placeholder="123" value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value })} />
            </Field>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Lock className="h-3.5 w-3.5" />
            Mock Stripe checkout — no real charges. Use test card 4242…
          </div>

          <Button
            type="submit"
            className={cn('w-full', step === 'processing' && 'opacity-80')}
            disabled={step === 'processing'}
          >
            {step === 'processing' ? 'Processing…' : payLabel}
          </Button>
        </form>
      )}
    </Modal>
  )
}
