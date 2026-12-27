import type {
  StartMockExamAttemptRequest,
  RetryMockExamAttemptRequest,
} from '@inzpro/api-client/modules/mock-exams'
import type { MockExamAttempt } from '@inzpro/api-contracts/modules/mock-exams/responses'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  AttemptQuestionPosition,
  finishedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { mockExamKeys } from '@inzpro/queries/modules/mock-exams/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'

import { useRefreshMockExamProgress } from './useRefreshMockExamProgress'

export const useStartMockExamMutation = <
  Request extends StartMockExamAttemptRequest | RetryMockExamAttemptRequest,
>(
  userId: UserId,
  start: (request: Request) => Promise<MockExamAttempt>,
) => {
  const client = useQueryClient()
  const navigate = useNavigate()
  const refreshProgress = useRefreshMockExamProgress(userId)

  return useMutation({
    mutationFn: start,
    onSuccess: async (attempt, { params: { qualificationPathId } }) => {
      if (attempt.status === finishedAttempt) {
        await refreshProgress(qualificationPathId, attempt.id)
      } else {
        await client.invalidateQueries({
          queryKey: mockExamKeys.path(userId, qualificationPathId),
          refetchType: 'none',
        })
      }

      client.setQueryData(
        mockExamKeys.getMockExamAttempt(userId, {
          params: { qualificationPathId, attemptId: attempt.id },
        }),
        attempt,
      )

      await navigate({
        to: '/pisemny/egzamin/podejscie/$attemptId/$questionNumber',
        params: { attemptId: attempt.id, questionNumber: AttemptQuestionPosition.make(1) },
        replace: true,
      })
    },
    onError: async (_, { params }) => {
      await client.invalidateQueries({
        queryKey: mockExamKeys.path(userId, params.qualificationPathId),
        refetchType: 'none',
      })

      if ('attemptId' in params) {
        await client.invalidateQueries({
          queryKey: mockExamKeys.getMockExamAttempt(userId, { params }),
        })
      }
    },
  })
}
