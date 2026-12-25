import type { FinishMockExamAttemptError } from '@inzpro/api-client/modules/mock-exams'
import type { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { mockExamKeys } from '@inzpro/queries/modules/mock-exams/keys'
import { mockExamAttemptQueryOptions } from '@inzpro/queries/modules/mock-exams/queries'
import { toast } from '@inzpro/ui/components/toast'
import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query'
import { constVoid } from 'effect/Function'
import { useCollectLearningRewards } from '~platform/features/learningXp/hooks/useCollectLearningRewards'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { useHydratedQueryData } from '~platform/hooks/useHydratedQueryData'
import { apiHttpClient } from '~platform/lib/api-client'

import { finishExam } from '../actions'
import { openQuestionsOf, saveAnswerMutationKey } from '../utils'
import { endAttemptErrorMessage } from '../utils'

export const useFinishAttempt = (attemptId: MockExamAttemptId) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const client = useQueryClient()
  const collectRewards = useCollectLearningRewards(user.id)
  const isSavingAnswer = useIsMutating({ mutationKey: saveAnswerMutationKey(attemptId) }) > 0
  const params = { qualificationPathId: selectedPath.id, attemptId }

  const needsConfirmation = useHydratedQueryData({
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
      collectRewards({ awardedXp: result.attempt.earnedXp, rewards: result.rewards })
    },
    onError: () =>
      client.invalidateQueries({
        queryKey: mockExamKeys.attempt(user.id, selectedPath.id, attemptId),
      }),
  })

  const finish = () =>
    toast
      .promise(mutation.mutateAsync({ params }), {
        loading: { title: 'Zapisywanie wyniku…' },
        success: { title: 'Egzamin został zakończony.' },
        error: (error: FinishMockExamAttemptError | Error) => ({
          title: endAttemptErrorMessage(
            error,
            'Nie udało się zakończyć egzaminu. Spróbuj ponownie.',
          ),
        }),
      })
      .catch(constVoid)

  return { isPending: mutation.isPending || isSavingAnswer, needsConfirmation, finish }
}
