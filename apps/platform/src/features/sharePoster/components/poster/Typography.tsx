import { posterTypographyClassNames } from '@inzpro/utils/poster-styles'
import type React from 'react'
import { cx } from 'tailwind-variants'

type TypographyVariantProps = {
  size?: keyof typeof posterTypographyClassNames.size
  color?: keyof typeof posterTypographyClassNames.color
}

type TypographyProps = TypographyVariantProps & {
  children: React.ReactNode
  className?: string
}

export const Typography: React.FC<TypographyProps> = ({
  children,
  className,
  color = 'primary-foreground',
  size = 'md',
}) => (
  <span
    className={cx(
      posterTypographyClassNames.size[size],
      posterTypographyClassNames.color[color],
      className,
    )}
  >
    {children}
  </span>
)
