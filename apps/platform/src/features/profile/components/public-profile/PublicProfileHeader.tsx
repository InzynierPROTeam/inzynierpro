import type { PublicProfile } from '@inzpro/api-contracts/modules/profiles/responses'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import type React from 'react'
import { UserAvatar } from '~platform/components/UserAvatar'

type PublicProfileHeaderProps = { userId: UserId; profile: PublicProfile }

export const PublicProfileHeader: React.FC<PublicProfileHeaderProps> = ({ userId, profile }) => (
  <div className="flex items-center gap-4">
    <UserAvatar
      user={{ id: userId, name: profile.name, image: profile.image }}
      size="lg"
    />
    <h1 className="min-w-0 text-2xl font-semibold break-words">{profile.name}</h1>
  </div>
)

export const PublicProfileHeaderSkeleton = () => (
  <div
    aria-hidden
    className="flex items-center gap-4"
  >
    <Skeleton className="size-10 shrink-0 rounded-full" />
    <TextSkeleton
      size="2xl"
      className="w-48"
    />
  </div>
)
