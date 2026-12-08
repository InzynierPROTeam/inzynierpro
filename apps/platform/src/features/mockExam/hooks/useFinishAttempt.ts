import type { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { mockExamKeys } from '@inzpro/queries/modules/mock-exams/keys'
import { mockExamAttemptQueryOptions } from '@inzpro/queries/modules/mock-exams/queries'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { constVoid } from 'effect/Function'
import { useShowLearningRewards } from '~platform/features/learningXp/hooks/useShowLearningRewards'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { finishExam } from '../actions'
import { openQuestionsOf } from '../utils'

export const useFinishAttempt = (attemptId: MockExamAttemptId) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const client = useQueryClient()
  const showRewards = useShowLearningRewards(user.id)
  const params = { qualificationPathId: selectedPath.id, attemptId }

  const { data: needsConfirmation = false } = useQuery({
    ...mockExamAttemptQueryOptions(apiHttpClient, user.id, { params }),
    select: attempt => {
      const { unanswered, flagged } = openQuestionsOf(attempt)

      return unanswered > 0 || flagged > 0
    },
  })

  const mutation = useMutation({
    mutationFn: finishExam,
    onSuccess: result => {
      const attemptKey = mockExamKeys.getMockExamAttempt(user.id, { params })

      if (result === null) {
        client.setQueryData(attemptKey, null)

        return
      }

      client.setQueryData(attemptKey, result.attempt)
      showRewards(result.rewards)
    },
  })

  const finish = () =>
    toast
      .promise(mutation.mutateAsync({ params }), {
        loading: { title: 'Zapisywanie wyniku…' },
        success: { title: 'Egzamin został zakończony.' },
        error: () => ({ title: 'Nie udało się zakończyć egzaminu. Spróbuj ponownie.' }),
      })
      .catch(constVoid)

  return { isPending: mutation.isPending, needsConfirmation, finish }
}
