import type { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { mockExamKeys } from '@inzpro/queries/modules/mock-exams/keys'
import { mockExamAttemptQueryOptions } from '@inzpro/queries/modules/mock-exams/queries'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { pauseExam, resumeExam } from '../actions'
import { endAttemptErrorMessage } from '../utils'

const useChangeAttemptPauseMutation = (
  attemptId: MockExamAttemptId,
  change: typeof pauseExam | typeof resumeExam,
  failure: string,
) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const client = useQueryClient()
  const params = { qualificationPathId: selectedPath.id, attemptId }
  const attempt = mockExamAttemptQueryOptions(apiHttpClient, user.id, { params })

  const mutation = useMutation({
    mutationFn: change,
    onSuccess: async result => {
      await client.invalidateQueries({
        queryKey: mockExamKeys.path(user.id, selectedPath.id),
        refetchType: 'none',
      })
      client.setQueryData(attempt.queryKey, result)
    },
    onError: error => {
      toast.error(endAttemptErrorMessage(error, failure))

      return client.invalidateQueries(attempt)
    },
  })

  return { isPending: mutation.isPending, change: () => mutation.mutate({ params }) }
}

export const usePauseAttempt = (attemptId: MockExamAttemptId) =>
  useChangeAttemptPauseMutation(
    attemptId,
    pauseExam,
    'Nie udało się wstrzymać egzaminu. Spróbuj ponownie.',
  )

export const useResumeAttempt = (attemptId: MockExamAttemptId) =>
  useChangeAttemptPauseMutation(
    attemptId,
    resumeExam,
    'Nie udało się wznowić egzaminu. Spróbuj ponownie.',
  )
