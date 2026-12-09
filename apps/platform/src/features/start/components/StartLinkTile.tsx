import { Card, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { Link, type RegisteredRouter, type ValidateLinkOptions } from '@tanstack/react-router'
import type React from 'react'
import { cx } from 'tailwind-variants'
import { TileDetailsFooter } from '~platform/components/TileDetailsFooter'

type StartLinkTileProps = {
  title: string
  icon?: React.ReactNode
  background?: React.ComponentProps<typeof Card>['background']
  className?: string
  children: React.ReactNode
} & Pick<ValidateLinkOptions<RegisteredRouter>, 'to'>

export const StartLinkTile: React.FC<StartLinkTileProps> = ({
  title,
  icon,
  background,
  className,
  children,
  to,
}) => (
  <Card
    size="sm"
    className={cx(
      'has-focus-visible:ring-ring/50 relative col-span-3 justify-between has-focus-visible:ring-3 @max-3xl:col-span-6 @max-xs:col-span-full',
      className,
    )}
    background={background}
  >
    <CardHeader className="flex items-center gap-2.5">
      {icon !== undefined && (
        <IconWrapper
          size="sm"
          variant={background === undefined ? 'muted' : 'primary-foreground-soft'}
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
    <TileDetailsFooter />
  </Card>
)
