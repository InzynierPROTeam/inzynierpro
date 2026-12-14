import type { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { cn, cx } from 'tailwind-variants'

import { badgeDesignOf } from '../config/badges'

const iconStrokeWidth = 2.2

const tones = {
  amber: 'from-amber-100 via-amber-300 to-amber-600 text-amber-950',
  orange: 'from-orange-100 via-orange-300 to-orange-600 text-orange-950',
  rose: 'from-rose-100 via-rose-300 to-rose-600 text-rose-950',
  violet: 'from-violet-100 via-violet-300 to-violet-600 text-violet-950',
  blue: 'from-sky-100 via-sky-300 to-blue-600 text-blue-950',
  teal: 'from-teal-100 via-teal-300 to-teal-600 text-teal-950',
}

type BadgeArtworkProps = { code: BadgeCode; className?: string }

export const BadgeArtwork = ({ code, className }: BadgeArtworkProps) => {
  const { icon: Icon, tone, number } = badgeDesignOf(code)

  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative inline-flex size-16 shrink-0 items-center justify-center rounded-full bg-linear-to-br shadow-[0_3px_0_--alpha(currentColor/48%),0_5px_12px_--alpha(currentColor/20%)]',
        tones[tone],
        className,
      )}
    >
      <span className="absolute inset-[8%] rounded-full border border-white/60 bg-white/25" />
      <span className="absolute inset-[15%] rounded-full border border-current/20" />
      <Icon
        className={cx(
          'text-primary-foreground absolute',
          number === undefined ? 'size-[43%]' : 'top-[19%] size-[39%]',
        )}
        strokeWidth={iconStrokeWidth}
      />
      {number !== undefined && (
        <span className="text-primary-foreground absolute inset-x-0 bottom-[20%] text-center text-[0.63em] leading-none font-black tracking-tight tabular-nums">
          {number}
        </span>
      )}
    </span>
  )
}
