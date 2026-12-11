import type { LearningXpResponse } from '@inzpro/api-contracts/modules/learning-xp/responses'
import { learningXpQueryOptions } from '@inzpro/queries/modules/learning-xp/queries'
import { Button, buttonVariants } from '@inzpro/ui/components/button'
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@inzpro/ui/components/popover'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Link, useLocation } from '@tanstack/react-router'
import { BrickWall } from 'lucide-react'
import type React from 'react'
import { cx } from 'tailwind-variants'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { useBricksFlight } from '../hooks/useBricksFlight'
import { formatBricks, xpHistorySectionId } from '../utils/bricks'
import { bricksTotalTarget } from '../utils/bricks-target'
import { BricksAmount } from './BricksAmount'
import { BricksExplanation } from './BricksExplanation'

type LearningXpTotalProps = { className?: string }

export const LearningXpTotal: React.FC<LearningXpTotalProps> = ({ className }) => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper
      fallback={<LearningXpTotalSkeleton className={className} />}
      errorFallback={() => <LearningXpTotalError className={className} />}
    >
      <SuspenseQuery
        options={learningXpQueryOptions(apiHttpClient, user.id)}
        isDataEmpty={() => false}
      >
        {data => (
          <LearningXpTotalPopover
            data={data}
            className={className}
          />
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const LearningXpTotalSkeleton: React.FC<LearningXpTotalProps> = ({ className }) => (
  <Button
    variant="ghost"
    size="lg"
    disabled
    className={className}
    aria-label="Wczytywanie cegiełek"
  >
    <span className="inline-flex items-center gap-1">
      <TextSkeleton className="w-5" />
      <BrickWall
        aria-hidden
        className="animate-pulse"
      />
    </span>
  </Button>
)

const LearningXpTotalError: React.FC<LearningXpTotalProps> = ({ className }) => (
  <Button
    variant="ghost"
    size="lg"
    disabled
    className={cx('text-muted-foreground', className)}
    aria-label="Nie udało się wczytać cegiełek"
  >
    <span className="inline-flex items-center gap-1">
      <span aria-hidden>–</span>
      <BrickWall aria-hidden />
    </span>
  </Button>
)

type LearningXpTotalPopoverProps = LearningXpTotalProps & { data: LearningXpResponse }

const LearningXpTotalPopover: React.FC<LearningXpTotalPopoverProps> = ({ data, className }) => {
  const popoverKey = useLocation({ select: location => `${location.pathname}#${location.hash}` })
  const { heldTotal } = useBricksFlight()
  const total = heldTotal ?? data.total

  return (
    <Popover key={popoverKey}>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="lg"
            className={className}
            aria-label={`Zebrane cegiełki: ${total}`}
            data-bricks-target={bricksTotalTarget}
          />
        }
      >
        <BricksAmount amount={total} />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-80"
      >
        <PopoverTitle>Masz {formatBricks(total)}</PopoverTitle>
        <BricksExplanation />
        <div className="flex gap-2">
          <Link
            to="/ranking"
            className={buttonVariants({ variant: 'primary', size: 'sm', className: 'flex-1' })}
          >
            Zobacz ranking
          </Link>
          <Link
            to="/profil/odznaki"
            hash={xpHistorySectionId}
            className={buttonVariants({ variant: 'outline', size: 'sm', className: 'flex-1' })}
          >
            Historia cegiełek
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  )
}
