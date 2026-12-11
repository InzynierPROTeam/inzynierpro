import type { EarnedBadge } from '@inzpro/api-contracts/modules/learning-xp/responses'
import { type BadgeCode, badgeRewards } from '@inzpro/domain/modules/learning-xp/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { formatDate } from '@inzpro/utils/date'
import { useId, useRef } from 'react'
import { cx } from 'tailwind-variants'

import { badgeDesignOf, badgeGroups, badgeNames } from '../config/badges'
import { formatBricks } from '../utils/bricks'
import { BadgeArtwork } from './BadgeArtwork'
import { badgeTileClassName } from './EarnedBadges'

type BadgeCollectionProps = { badges: ReadonlyArray<EarnedBadge> }

export const BadgeCollection = ({ badges }: BadgeCollectionProps) => {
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
}

const BadgeCard = ({ code, earnedAt }: BadgeCardProps) => {
  const trigger = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDivElement>(null)
  const artworkState = earnedAt === undefined && 'opacity-65 grayscale'
  const reward = '+' + formatBricks(badgeRewards[code])
  const rewardColor = earnedAt === undefined ? 'text-muted-foreground' : 'text-primary'

  const syncTransitionOrigin = (content: HTMLDivElement | null) => {
    dialog.current = content
    const tile = trigger.current?.getBoundingClientRect()

    if (!content || !tile || !content.offsetWidth || !content.offsetHeight) {
      return
    }

    const { clientWidth, clientHeight } = document.documentElement
    content.style.setProperty('--badge-tile-x', `${tile.left + (tile.width - clientWidth) / 2}px`)
    content.style.setProperty('--badge-tile-y', `${tile.top + (tile.height - clientHeight) / 2}px`)
    content.style.setProperty('--badge-tile-scale-x', String(tile.width / content.offsetWidth))
    content.style.setProperty('--badge-tile-scale-y', String(tile.height / content.offsetHeight))
  }

  return (
    <li className="min-w-0">
      <Dialog onOpenChange={open => !open && syncTransitionOrigin(dialog.current)}>
        <DialogTrigger
          ref={trigger}
          className={cx(
            badgeTileClassName,
            'h-full w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2',
          )}
        >
          <BadgeArtwork
            code={code}
            className={cx('text-sm', artworkState)}
          />
          <span className="text-sm leading-snug font-semibold">{badgeNames[code]}</span>
          <span className={cx('mt-auto text-xs font-bold', rewardColor)}>{reward}</span>
        </DialogTrigger>
        <DialogContent
          ref={syncTransitionOrigin}
          data-badge-details=""
          className="bg-card flex max-w-[min(calc(100%-2rem),25rem)] flex-col items-center gap-5 p-6 text-center data-closed:animate-none data-open:animate-none sm:max-w-100"
        >
          <div className={cx('mt-2', artworkState)}>
            <div
              data-badge-coin=""
              className="relative size-28"
            >
              <BadgeArtwork
                code={code}
                className="size-full text-2xl backface-hidden"
              />
              <BadgeArtwork
                code={code}
                className="absolute inset-0 size-full rotate-y-180 text-2xl backface-hidden"
              />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <DialogTitle className="text-xl leading-tight font-bold">
              {badgeNames[code]}
            </DialogTitle>
            <DialogDescription>{badgeDesignOf(code).description}</DialogDescription>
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
        </DialogContent>
      </Dialog>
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
