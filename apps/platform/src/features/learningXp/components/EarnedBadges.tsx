import type { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { ItemGroup } from '@inzpro/ui/components/item'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import type React from 'react'

import { badgeNames } from '../config/badges'
import { BadgeArtwork } from './BadgeArtwork'

export const badgeTileClassName =
  'bg-card flex min-h-36 flex-col items-center justify-start gap-3 rounded-2xl border px-3 py-4 text-center'

type EarnedBadgesProps = { readonly badges: ReadonlyArray<{ code: BadgeCode }> }

export const EarnedBadges: React.FC<EarnedBadgesProps> = ({ badges }) => (
  <EarnedBadgeList>
    {badges.map(({ code }) => (
      <li
        key={code}
        className={badgeTileClassName}
      >
        <BadgeArtwork
          code={code}
          className="text-sm"
        />
        <p className="text-sm leading-snug font-semibold">{badgeNames[code]}</p>
      </li>
    ))}
  </EarnedBadgeList>
)

type EarnedBadgeListProps = { children: React.ReactNode }

export const EarnedBadgeList: React.FC<EarnedBadgeListProps> = ({ children }) => (
  <ItemGroup
    render={<ul />}
    aria-label="Zdobyte odznaki"
    className="grid grid-cols-2 gap-3 @lg:grid-cols-3 @3xl:grid-cols-4"
  >
    {children}
  </ItemGroup>
)

export const EarnedBadgeItemSkeleton = () => (
  <li
    aria-hidden
    className={badgeTileClassName}
  >
    <Skeleton className="size-16 rounded-full" />
    <TextSkeleton
      size="sm"
      className="w-3/4"
    />
  </li>
)
