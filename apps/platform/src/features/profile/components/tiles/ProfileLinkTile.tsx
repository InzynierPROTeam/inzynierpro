import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { Link, type RegisteredRouter, type ValidateLinkOptions } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import type React from 'react'
import { cx } from 'tailwind-variants'

type ProfileLinkTileProps = {
  title: string
  icon: React.ReactNode
  description: React.ReactNode
  className?: string
} & Pick<ValidateLinkOptions<RegisteredRouter>, 'to' | 'params' | 'search'>

export const ProfileLinkTile: React.FC<ProfileLinkTileProps> = ({
  title,
  icon,
  description,
  className,
  ...link
}) => (
  <Card
    className={cx(
      'group/hover hover:bg-muted/40 has-focus-visible:ring-ring/50 relative transition-colors has-focus-visible:ring-3',
      className,
    )}
  >
    <CardHeader className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2.5">
        <IconWrapper
          size="sm"
          variant="muted"
        >
          {icon}
        </IconWrapper>
        <CardTitle className="font-semibold">
          <h2>
            <Link
              {...link}
              className="outline-none after:absolute after:inset-0"
            >
              {title}
            </Link>
          </h2>
        </CardTitle>
      </div>
      <CardDescription className="text-sm">{description}</CardDescription>
    </CardHeader>
    <CardFooter className="mt-auto justify-end">
      <span
        aria-hidden
        className="flex items-center gap-1.5 text-xs"
      >
        Zobacz więcej
        <ArrowRight className="size-3 transition-transform group-hover/hover:translate-x-0.5" />
      </span>
    </CardFooter>
  </Card>
)
