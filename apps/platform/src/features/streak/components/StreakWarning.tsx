import { streakQueryOptions } from '@inzpro/queries/modules/streak/queries'
import { CardContent } from '@inzpro/ui/components/card'
import { getCurrentDate } from '@inzpro/utils/date'
import { useQuery } from '@tanstack/react-query'
import { Option } from 'effect'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { formatAnswers, getStreakWarningAnswersLeft } from '../utils'

export const StreakWarning = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const { data: streak } = useQuery(streakQueryOptions(apiHttpClient, user.id))

  if (streak === undefined) {
    return null
  }

  return Option.match(getStreakWarningAnswersLeft(streak, getCurrentDate()), {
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
