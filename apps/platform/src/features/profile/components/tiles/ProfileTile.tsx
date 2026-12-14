import { Card, CardDescription, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import type React from 'react'
import { cx } from 'tailwind-variants'

const compactSize = 'xs'

export const profileTileActionClassName = 'outline-none after:absolute after:inset-0'

type ProfileTileProps = {
  action: React.ReactNode
  icon: React.ReactNode
  description: React.ReactNode
  className?: string
} & Pick<React.ComponentProps<typeof Card>, 'size'>

export const ProfileTile: React.FC<ProfileTileProps> = ({
  action,
  icon,
  description,
  className,
  size,
}) => (
  <Card
    size={size}
    className={cx(
      'group/hover hover:bg-muted/40 has-focus-visible:ring-ring/50 relative transition-colors has-focus-visible:ring-3',
      className,
    )}
  >
    <CardHeader className="flex flex-col gap-2">
      <div className="flex items-center gap-2.5">
        <IconWrapper
          size={size === compactSize ? 'xs' : 'sm'}
          variant="muted"
        >
          {icon}
        </IconWrapper>
        <CardTitle className={cx('font-semibold', size === compactSize && 'text-sm')}>
          <h2>{action}</h2>
        </CardTitle>
      </div>
      <CardDescription className={cx(size === compactSize && 'text-xs')}>
        {description}
      </CardDescription>
    </CardHeader>
  </Card>
)
