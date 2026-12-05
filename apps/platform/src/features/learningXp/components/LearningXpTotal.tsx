import { learningXpQueryOptions } from '@inzpro/queries/modules/learning-xp/queries'
import { Button, buttonVariants } from '@inzpro/ui/components/button'
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@inzpro/ui/components/popover'
import { useQuery } from '@tanstack/react-query'
import { Link, useLocation } from '@tanstack/react-router'
import type React from 'react'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { formatBricks } from '../utils/bricks'
import { BricksAmount } from './BricksAmount'
import { BricksExplanation } from './BricksExplanation'

type LearningXpTotalProps = { className?: string }

export const LearningXpTotal: React.FC<LearningXpTotalProps> = ({ className }) => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const { data } = useQuery(learningXpQueryOptions(apiHttpClient, user.id))
  const pathname = useLocation({ select: location => location.pathname })

  return data === undefined ? null : (
    <Popover key={pathname}>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="lg"
            className={className}
            aria-label={`Zebrane cegiełki: ${data.total}`}
          />
        }
      >
        <BricksAmount amount={data.total} />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-80"
      >
        <PopoverTitle>Masz {formatBricks(data.total)}</PopoverTitle>
        <BricksExplanation />
        <div className="flex flex-wrap gap-2">
          <Link
            to="/ranking"
            className={buttonVariants({ variant: 'primary', size: 'sm' })}
          >
            Zobacz ranking
          </Link>
          <Link
            to="/profil/odznaki"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            Historia cegiełek
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  )
}
