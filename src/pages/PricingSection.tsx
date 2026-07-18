import { Check, Mail } from 'lucide-react'
import { PRICING_TIERS } from '@/data/constants'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import type { PlanTier } from '@/types'
import { cn } from '@/lib/utils'

export function PricingSection({
  onSubscribe,
  currentPlan,
}: {
  onSubscribe: (plan: PlanTier) => void
  currentPlan?: PlanTier
  showCheckoutHint?: boolean
}) {
  return (
    <section className="bg-slate-50 py-20 dark:bg-slate-950">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-teal-600">Pricing</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-navy-900 dark:text-white sm:text-4xl">
            Start free on Trial
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            New accounts get Trial access with simulated document extraction. Professional and
            Enterprise unlock real SpaceXAI parsing — contact sales to upgrade.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {PRICING_TIERS.map((tier) => {
            const isCurrent =
              currentPlan === tier.id || (currentPlan === 'starter' && tier.id === 'starter')
            return (
              <Card
                key={tier.id}
                className={cn(
                  'relative flex flex-col overflow-hidden transition',
                  tier.highlighted &&
                    'border-teal-500 shadow-lg shadow-teal-600/10 ring-1 ring-teal-500/30 dark:border-teal-400/50'
                )}
              >
                {tier.highlighted && (
                  <div className="bg-teal-600 py-1 text-center text-xs font-bold uppercase tracking-wide text-white">
                    Most popular
                  </div>
                )}
                <CardContent className="flex flex-1 flex-col p-6">
                  <h3 className="text-lg font-bold text-navy-900 dark:text-white">
                    {tier.id === 'starter' ? 'Trial' : tier.name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{tier.description}</p>
                  <div className="mt-4 flex items-baseline gap-1">
                    {tier.price === null ? (
                      <span className="text-3xl font-extrabold text-navy-900 dark:text-white">Custom</span>
                    ) : (
                      <>
                        <span className="text-3xl font-extrabold text-navy-900 dark:text-white">
                          ${tier.price}
                        </span>
                        <span className="text-sm text-slate-500">
                          /{tier.period === 'forever' ? 'trial' : 'mo'}
                        </span>
                      </>
                    )}
                  </div>
                  <ul className="mt-6 flex-1 space-y-2.5">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Button
                    className="mt-8 w-full"
                    variant={tier.highlighted ? 'primary' : 'outline'}
                    disabled={isCurrent && tier.id === 'starter'}
                    onClick={() => onSubscribe(tier.id)}
                  >
                    {isCurrent && tier.id === 'starter'
                      ? 'Current plan'
                      : tier.id === 'starter'
                        ? 'Start free trial'
                        : (
                            <>
                              <Mail className="h-4 w-4" /> Contact sales
                            </>
                          )}
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <div className="mt-16 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/80">
                <th className="px-5 py-3 font-semibold text-navy-900 dark:text-white">Capability</th>
                <th className="px-5 py-3 font-semibold text-navy-900 dark:text-white">Trial</th>
                <th className="px-5 py-3 font-semibold text-navy-900 dark:text-white">Professional</th>
                <th className="px-5 py-3 font-semibold text-navy-900 dark:text-white">Enterprise</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {[
                ['Monthly FLHAs', '25', 'Unlimited', 'Unlimited'],
                ['Incident reports', '10', 'Unlimited', 'Unlimited'],
                ['Risk heatmap', 'Interactive', 'Interactive', 'Interactive + custom'],
                ['AI document extract', 'Simulated only', 'SpaceXAI included', 'SpaceXAI + custom'],
                ['Crews & field forms', 'Included', 'Included', 'Included + SSO'],
              ].map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, i) => (
                    <td
                      key={i}
                      className={cn(
                        'px-5 py-3',
                        i === 0
                          ? 'font-medium text-navy-900 dark:text-slate-100'
                          : 'text-slate-600 dark:text-slate-400'
                      )}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
