import type { MockExamAttempt } from '@inzpro/api-contracts/modules/mock-exams/responses'
import { learningXpKeys } from '@inzpro/queries/modules/learning-xp/keys'
import { mockExamKeys } from '@inzpro/queries/modules/mock-exams/keys'
import { notificationKeys } from '@inzpro/queries/modules/notifications/keys'
import { writtenStudyKeys } from '@inzpro/queries/modules/written-study/keys'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useEffect, useEffectEvent } from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { useRefreshStreak } from '~platform/features/streak/hooks/useRefreshStreak'

export const useLeaveEndedAttempt = (attempt: MockExamAttempt) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const client = useQueryClient()
  const navigate = useNavigate()
  const refreshStreak = useRefreshStreak(user.id)

  const leaveAttempt = useEffectEvent(async () => {
    await Promise.all([
      client.invalidateQueries({
        queryKey: writtenStudyKeys.questionDetails(user.id, selectedPath.id),
        refetchType: 'none',
      }),
      client.invalidateQueries({
        queryKey: mockExamKeys.path(user.id, selectedPath.id),
        refetchType: 'none',
      }),
      client.invalidateQueries({
        queryKey: mockExamKeys.review(user.id, selectedPath.id, attempt.id),
        refetchType: 'none',
      }),
      refreshStreak(),
      client.invalidateQueries({ queryKey: learningXpKeys.account(user.id) }),
      client.invalidateQueries({ queryKey: notificationKeys.account(user.id) }),
    ])

    if (attempt.status === 'abandoned') {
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
    if (attempt.status === 'finished' || attempt.status === 'abandoned') {
      void leaveAttempt()
    }
  }, [attempt.status])
}
