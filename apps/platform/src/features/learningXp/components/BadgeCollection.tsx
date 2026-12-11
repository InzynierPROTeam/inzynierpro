import type { EarnedBadge } from '@inzpro/api-contracts/modules/learning-xp/responses'
import { type BadgeCode, badgeRewards } from '@inzpro/domain/modules/learning-xp/badge'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { formatDate } from '@inzpro/utils/date'
import { useId, useState } from 'react'
import { cx } from 'tailwind-variants'

import { badgeDesignOf, badgeGroups, badgeNames } from '../config/badges'
import { formatBricks } from '../utils/bricks'
import { BadgeArtwork } from './BadgeArtwork'
import { badgeTileClassName } from './EarnedBadges'
import { MorphExpandCard } from './MorphExpandCard'

type BadgeCollectionProps = { badges: ReadonlyArray<EarnedBadge> }

export const BadgeCollection = ({ badges }: BadgeCollectionProps) => {
  const [openBadge, setOpenBadge] = useState<BadgeCode | null>(null)
  const earnedDates = new Map(badges.map(({ code, earnedAt }) => [code, earnedAt]))

  return (
    <div className="@container flex flex-col gap-8">
      {badgeGroups.map(group => (
        <BadgeGroup
          key={group.title}
          group={group}
        >
          {group.codes.map(code => (
            <BadgeCard
              key={code}
              code={code}
              earnedAt={earnedDates.get(code)}
              open={openBadge === code}
              onOpenChange={open => setOpenBadge(open ? code : null)}
            />
          ))}
        </BadgeGroup>
      ))}
    </div>
  )
}

type BadgeGroupProps = { group: (typeof badgeGroups)[number]; children: React.ReactNode }

const BadgeGroup = ({ group, children }: BadgeGroupProps) => {
  const titleId = useId()

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-3"
    >
      <h2
        id={titleId}
        className="text-xl font-bold tracking-tight"
      >
        {group.title}
      </h2>
      {'description' in group && (
        <p className="text-muted-foreground text-sm">{group.description}</p>
      )}
      <ul className="grid grid-cols-2 gap-3 @lg:grid-cols-3 @3xl:grid-cols-4">{children}</ul>
    </section>
  )
}

type BadgeCardProps = {
  code: BadgeCode
  earnedAt?: EarnedBadge['earnedAt']
  open: boolean
  onOpenChange: (open: boolean) => void
}

const BadgeCard = ({ code, earnedAt, open, onOpenChange }: BadgeCardProps) => {
  const artworkState = earnedAt === undefined && 'opacity-65 grayscale'
  const reward = '+' + formatBricks(badgeRewards[code])
  const rewardColor = earnedAt === undefined ? 'text-muted-foreground' : 'text-primary'

  return (
    <li className="min-w-0">
      <MorphExpandCard
        label={badgeNames[code]}
        open={open}
        onOpenChange={onOpenChange}
        className={cx(
          badgeTileClassName,
          'h-full w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2',
        )}
        summary={
          <>
            <BadgeArtwork
              code={code}
              className={cx('text-sm', artworkState)}
            />
            <span className="text-sm leading-snug font-semibold">{badgeNames[code]}</span>
            <span className={cx('mt-auto text-xs font-bold', rewardColor)}>{reward}</span>
          </>
        }
      >
        <div className="flex flex-col items-center gap-5 p-6 text-center">
          <BadgeArtwork
            code={code}
            className={cx('mt-2 size-28 text-2xl', artworkState)}
          />
          <div className="flex flex-col gap-2">
            <h2 className="text-xl leading-tight font-bold">{badgeNames[code]}</h2>
            <p className="text-muted-foreground text-sm">{badgeDesignOf(code).description}</p>
          </div>
          <div className="border-border flex w-full flex-wrap justify-between gap-2 border-t pt-4 text-left text-sm">
            <span className={cx('font-bold', rewardColor)}>{reward}</span>
            {earnedAt === undefined ? (
              <span className="text-muted-foreground">Jeszcze niezdobyta</span>
            ) : (
              <time
                className="text-muted-foreground"
                dateTime={earnedAt}
              >
                Zdobyta {formatDate(earnedAt)}
              </time>
            )}
          </div>
        </div>
      </MorphExpandCard>
    </li>
  )
}

export const BadgeCollectionSkeleton = () => (
  <div
    aria-hidden="true"
    className="@container flex flex-col gap-8"
  >
    {badgeGroups.map(group => (
      <BadgeGroup
        key={group.title}
        group={group}
      >
        {group.codes.map(code => (
          <li
            key={code}
            className={badgeTileClassName}
          >
            <Skeleton className="size-16 self-center rounded-full" />
            <Skeleton className="h-4 w-4/5" />

            <Skeleton className="mt-auto h-3 w-1/2" />
          </li>
        ))}
      </BadgeGroup>
    ))}
  </div>
)
