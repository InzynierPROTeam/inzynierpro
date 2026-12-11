import type { LearningRewards } from '@inzpro/api-contracts/modules/learning-xp/responses'
import { Button } from '@inzpro/ui/components/button'
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@inzpro/ui/components/dialog'
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react'

import { badgeNames } from '../config/badges'
import { formatBricks } from '../utils/bricks'
import { celebratedBadge, roundRewardTitle } from '../utils/rewards'
import { BadgeArtwork } from './BadgeArtwork'

type Celebration = {
  rewards: LearningRewards
  afterFeedback: boolean
}

const BadgeCelebrationContext = createContext<((celebration: Celebration) => void) | null>(null)

export const useBadgeCelebration = () => useContext(BadgeCelebrationContext)

type BadgeCelebrationsProps = { children: ReactNode }

export const BadgeCelebrations = ({ children }: BadgeCelebrationsProps) => {
  const [queue, setQueue] = useState<ReadonlyArray<Celebration>>([])
  const [visible, setVisible] = useState<Celebration | null>(null)
  const next = queue[0]

  useEffect(() => {
    if (visible !== null || next === undefined) {
      return
    }

    const timer = window.setTimeout(
      () => {
        setVisible(next)
        setQueue(current => current.slice(1))
      },
      next.afterFeedback ? 1000 : 0,
    )

    return () => window.clearTimeout(timer)
  }, [next, visible])

  return (
    <BadgeCelebrationContext value={celebration => setQueue(current => [...current, celebration])}>
      {children}
      {visible !== null && (
        <BadgeCelebration
          rewards={visible.rewards}
          close={() => setVisible(null)}
        />
      )}
    </BadgeCelebrationContext>
  )
}

type BadgeCelebrationProps = { rewards: LearningRewards; close: () => void }

const BadgeCelebration = ({ rewards, close }: BadgeCelebrationProps) => {
  const lead = celebratedBadge(rewards)

  if (!lead) {
    return null
  }

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      close()
    }
  }

  return (
    <Dialog
      open
      onOpenChange={handleOpenChange}
    >
      <DialogContent
        showCloseButton={false}
        className="bg-background text-foreground inset-0 flex h-dvh max-h-none w-full max-w-none translate-none flex-col rounded-none p-0 ring-0 duration-0 data-closed:animate-none data-open:animate-none sm:max-w-none md:max-h-none"
      >
        <div className="m-auto flex w-full max-w-md flex-col items-center gap-6 px-6 py-10 text-center">
          <div className="relative flex size-50 items-center justify-center">
            <div className="bg-primary/8 absolute inset-0 rounded-full" />
            <div className="border-primary/15 absolute inset-[10%] rounded-full border" />
            <BadgeArtwork
              code={lead.code}
              className="size-33 text-3xl motion-safe:animate-[badge-reveal_360ms_var(--ease-out-strong)_both]"
            />
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-muted-foreground text-sm font-bold">Nowa odznaka</p>
            <DialogTitle className="text-3xl leading-tight font-black tracking-tight sm:text-4xl">
              {badgeNames[lead.code]}
            </DialogTitle>
            <p className="text-primary text-lg font-bold">+{formatBricks(lead.xp)}</p>
          </div>
          <ExtraRewards
            rewards={rewards}
            lead={lead.code}
          />
          <DialogClose
            render={
              <Button
                size="lg"
                className="mx-auto w-full max-w-64"
              />
            }
          >
            Dalej
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  )
}

type ExtraRewardsProps = {
  rewards: LearningRewards
  lead: LearningRewards['badges'][number]['code']
}

const ExtraRewards = ({ rewards, lead }: ExtraRewardsProps) => {
  const bonuses = rewards.badges.filter(badge => badge.code !== lead)

  if (bonuses.length === 0 && rewards.roundReward === null) {
    return null
  }

  return (
    <ul className="bg-muted flex w-full flex-col gap-3 rounded-2xl p-4 text-left text-sm">
      {rewards.roundReward !== null && (
        <li className="flex items-center justify-between gap-3">
          <span>{roundRewardTitle(rewards.roundReward.part)}</span>
          <span className="shrink-0 font-bold">+{formatBricks(rewards.roundReward.xp)}</span>
        </li>
      )}
      {bonuses.map(badge => (
        <li
          key={badge.code}
          className="flex items-center gap-3"
        >
          <BadgeArtwork
            code={badge.code}
            className="size-8 text-[0.55rem]"
          />
          <span className="flex-1">{badgeNames[badge.code]}</span>
          <span className="shrink-0 font-bold">+{formatBricks(badge.xp)}</span>
        </li>
      ))}
    </ul>
  )
}
