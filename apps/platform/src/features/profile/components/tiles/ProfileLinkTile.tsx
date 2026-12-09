import { Link, type RegisteredRouter, type ValidateLinkOptions } from '@tanstack/react-router'
import type React from 'react'

import { ProfileTile, profileTileActionClassName } from './ProfileTile'

type ProfileLinkTileProps = {
  title: string
  icon: React.ReactNode
  description: React.ReactNode
  className?: string
} & Pick<React.ComponentProps<typeof ProfileTile>, 'size'> &
  Pick<ValidateLinkOptions<RegisteredRouter>, 'to' | 'params' | 'search'>

export const ProfileLinkTile: React.FC<ProfileLinkTileProps> = ({
  title,
  icon,
  description,
  className,
  size,
  ...link
}) => (
  <ProfileTile
    size={size}
    icon={icon}
    description={description}
    className={className}
    action={
      <Link
        {...link}
        className={profileTileActionClassName}
      >
        {title}
      </Link>
    }
  />
)
