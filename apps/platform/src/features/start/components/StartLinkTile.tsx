import { Card, CardFooter, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { Link, type RegisteredRouter, type ValidateLinkOptions } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import type React from 'react'
import { cx } from 'tailwind-variants'

type StartLinkTileProps = {
  title: string
  icon?: React.ReactNode
  gradient?: 'blue-light' | 'brand'
  className?: string
  children: React.ReactNode
} & Pick<ValidateLinkOptions<RegisteredRouter>, 'to'>

export const StartLinkTile: React.FC<StartLinkTileProps> = ({
  title,
  icon,
  gradient,
  className,
  children,
  to,
}) => (
  <Card
    size="sm"
    className={cx(
      'has-focus-visible:ring-ring/50 relative col-span-3 justify-between has-focus-visible:ring-3 @max-3xl:col-span-6 @max-xs:col-span-full',
      gradient !== undefined && 'text-primary-foreground bg-linear-to-br',
      gradient === 'blue-light' && 'gradient-brand-blue-light',
      gradient === 'brand' && 'gradient-brand',
      className,
    )}
  >
    <CardHeader className="flex items-center gap-2.5">
      {icon !== undefined && (
        <IconWrapper
          size="sm"
          variant={gradient ? 'primary-foreground-soft' : 'muted'}
        >
          {icon}
        </IconWrapper>
      )}
      <CardTitle className="font-semibold">
        <h2>
          <Link
            to={to}
            className="outline-none after:absolute after:inset-0"
          >
            {title}
          </Link>
        </h2>
      </CardTitle>
    </CardHeader>
    {children}
    <CardFooter className="justify-end">
      <span
        aria-hidden
        className="flex items-center gap-0.5 text-xs text-current/70"
      >
        Zobacz szczegóły
        <ChevronRight className="size-4 transition-transform group-hover/card:translate-x-0.5" />
      </span>
    </CardFooter>
  </Card>
)
