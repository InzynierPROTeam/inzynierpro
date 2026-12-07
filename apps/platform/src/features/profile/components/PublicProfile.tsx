import type { PublicProfile as PublicProfileData } from '@inzpro/api-contracts/modules/profiles/responses'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type React from 'react'

import {
  PublicProfileHeader,
  PublicProfileHeaderSkeleton,
} from './public-profile/PublicProfileHeader'
import { PublicProfileStats, PublicProfileStatsSkeleton } from './public-profile/PublicProfileStats'

type PublicProfileProps = { userId: UserId; profile: PublicProfileData }

export const PublicProfile: React.FC<PublicProfileProps> = ({ userId, profile }) => (
  <div className="flex flex-col gap-8">
    <PublicProfileHeader
      userId={userId}
      profile={profile}
    />
    <PublicProfileStats profile={profile} />
  </div>
)

export const PublicProfileSkeleton = () => (
  <div className="flex flex-col gap-8">
    <PublicProfileHeaderSkeleton />
    <PublicProfileStatsSkeleton />
  </div>
)
