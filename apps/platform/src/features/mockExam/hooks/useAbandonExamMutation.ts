import type { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { mockExamKeys } from '@inzpro/queries/modules/mock-exams/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { abandonExam } from '../actions'

export const useAbandonExamMutation = (attemptId: MockExamAttemptId) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const params = { qualificationPathId: selectedPath.id, attemptId }
  const client = useQueryClient()

  return useMutation({
    mutationFn: abandonExam,
    onSuccess: result =>
      client.setQueryData(mockExamKeys.getMockExamAttempt(user.id, { params }), result),
    onError: () =>
      client.invalidateQueries({
        queryKey: mockExamKeys.attempt(user.id, selectedPath.id, attemptId),
      }),
  })
}
