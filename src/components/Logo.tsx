import { cn } from '@/lib/utils'
import logoLockup from '@/assets/logo.png'
import logoMark from '@/assets/logo-mark.png'

/**
 * Brand logo from Logo.jpg (cropped).
 * Full lockup: shield + DYNAMIC RISK SAFETY wordmark.
 * Icon-only: shield mark for collapsed sidebar.
 */
export function Logo({
  className,
  dark = false,
  showWordmark = true,
  size = 'md',
}: {
  className?: string
  dark?: boolean
  showWordmark?: boolean
  size?: 'sm' | 'md' | 'lg'
}) {
  if (!showWordmark) {
    const dim = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9'
    return (
      <div
        className={cn(
          'flex shrink-0 items-center justify-center overflow-hidden rounded-lg',
          dim,
          dark && 'bg-white/5 ring-1 ring-white/10',
          className
        )}
        aria-label="Dynamic Risk Safety"
      >
        <img
          src={logoMark}
          alt=""
          className="h-[90%] w-[90%] object-contain"
          draggable={false}
        />
      </div>
    )
  }

  const height = size === 'sm' ? 'h-8' : size === 'lg' ? 'h-12' : 'h-10'
  const maxW = size === 'sm' ? 'max-w-[160px]' : size === 'lg' ? 'max-w-[260px]' : 'max-w-[200px]'

  return (
    <div className={cn('flex items-center', className)}>
      <img
        src={logoLockup}
        alt="Dynamic Risk Safety"
        className={cn(
          'w-auto object-contain object-left',
          height,
          maxW,
          // Slight lift on dark surfaces so cyan pops
          dark && 'drop-shadow-[0_0_12px_rgba(0,180,166,0.25)]'
        )}
        draggable={false}
      />
    </div>
  )
}
