import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-900/5 dark:border-slate-700/80 dark:bg-slate-900/80 dark:shadow-black/20',
        className
      )}
      {...props}
    />
  )
}

export function CardHeader({
  className,
  title,
  description,
  action,
  children,
}: {
  className?: string
  title?: string
  description?: string
  action?: ReactNode
  children?: ReactNode
}) {
  return (
    <div className={cn('flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-800', className)}>
      <div className="min-w-0">
        {title && <h3 className="text-sm font-semibold text-navy-900 dark:text-white">{title}</h3>}
        {description && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{description}</p>}
        {children}
      </div>
      {action}
    </div>
  )
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-5', className)} {...props} />
}
