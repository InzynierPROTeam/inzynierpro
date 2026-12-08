import type { ExamAccessScope } from '@inzpro/domain/modules/preparation/exam-access'
import type { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { examSessionsQueryOptions } from '@inzpro/queries/modules/exam-calendar/queries'
import { useQueryClient } from '@tanstack/react-query'
import { Effect } from 'effect'
import { useEffect } from 'react'
import { apiHttpClient } from '~platform/lib/api-client'

import { onboardingSessionsLimit } from '../config'

type PrefetchExamSessionsProps = {
  specializationId: SpecializationId
  accessScope: ExamAccessScope
}

export const PrefetchExamSessions: React.FC<PrefetchExamSessionsProps> = ({
  specializationId,
  accessScope,
}) => {
  const queryClient = useQueryClient()
  useEffect(() => {
    void Effect.runPromise(
      Effect.tryPromise(() =>
        queryClient.query(
          examSessionsQueryOptions(apiHttpClient, {
            query: { specializationId, accessScope, limit: onboardingSessionsLimit },
          }),
        ),
      ).pipe(Effect.ignore),
    )
  }, [queryClient, specializationId, accessScope])

  return null
}
