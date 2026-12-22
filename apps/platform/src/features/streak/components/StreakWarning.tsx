import type { Streak } from '@inzpro/api-contracts/modules/streak/responses'
import { streakQueryOptions } from '@inzpro/queries/modules/streak/queries'
import { useCurrentTime } from '@inzpro/react-utils/current-time'
import { CardContent } from '@inzpro/ui/components/card'
import { Option } from 'effect'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { formatAnswers, getStreakWarningAnswersLeft } from '../utils'

export const StreakWarning = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper
      fallback={null}
      errorFallback={() => null}
    >
      <SuspenseQuery
        options={streakQueryOptions(apiHttpClient, user.id)}
        isDataEmpty={() => false}
      >
        {streak => <StreakWarningMessage streak={streak} />}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

type StreakWarningMessageProps = { streak: Streak }

const StreakWarningMessage: React.FC<StreakWarningMessageProps> = ({ streak }) => {
  const now = useCurrentTime()

  return Option.match(getStreakWarningAnswersLeft(streak, now), {
    onNone: () => null,
    onSome: answersLeft => (
      <CardContent>
        <p className="text-destructive text-sm">
          Twoja seria dni nauki jest zagrożona: jeszcze {formatAnswers(answersLeft)} dzisiaj.
        </p>
      </CardContent>
    ),
  })
}
