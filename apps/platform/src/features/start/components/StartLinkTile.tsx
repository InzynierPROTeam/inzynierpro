import { Card, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { Link, type RegisteredRouter, type ValidateLinkOptions } from '@tanstack/react-router'
import type React from 'react'
import { cx } from 'tailwind-variants'
import { TileDetailsFooter } from '~platform/components/TileDetailsFooter'

type StartLinkTileProps = {
  title: string
  heading?: 'h2' | 'h3'
  icon?: React.ReactNode
  background?: React.ComponentProps<typeof Card>['background']
  className?: string
  children: React.ReactNode
} & Pick<ValidateLinkOptions<RegisteredRouter>, 'to' | 'preload'>

export const StartLinkTile: React.FC<StartLinkTileProps> = ({
  title,
  heading: Heading = 'h3',
  icon,
  background,
  className,
  children,
  to,
  preload,
}) => (
  <Card
    size="sm"
    className={cx(
      'has-focus-visible:ring-ring/50 relative justify-between has-focus-visible:ring-3',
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
        <Heading>
          <Link
            to={to}
            preload={preload}
            className="outline-none after:absolute after:inset-0"
          >
            {title}
          </Link>
        </Heading>
      </CardTitle>
    </CardHeader>
    {children}
    <TileDetailsFooter />
  </Card>
)
