import type { MockExamAttempt } from '@inzpro/api-contracts/modules/mock-exams/responses'
import {
  abandonedAttempt,
  finishedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { useNavigate } from '@tanstack/react-router'
import { useEffect, useEffectEvent } from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useRefreshMockExamProgress } from './useRefreshMockExamProgress'

export const useLeaveEndedAttempt = (attempt: MockExamAttempt) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const navigate = useNavigate()
  const refreshProgress = useRefreshMockExamProgress(user.id)

  const leaveAttempt = useEffectEvent(async () => {
    await refreshProgress(selectedPath.id, attempt.id)

    if (attempt.status === abandonedAttempt) {
      await navigate({ to: '/pisemny/egzamin', replace: true })

      return
    }

    await navigate({
      to: '/pisemny/egzamin/podejscie/$attemptId/podsumowanie',
      params: { attemptId: attempt.id },
      replace: true,
    })
  })

  useEffect(() => {
    if (attempt.status === finishedAttempt || attempt.status === abandonedAttempt) {
      void leaveAttempt()
    }
  }, [attempt.status])
}
