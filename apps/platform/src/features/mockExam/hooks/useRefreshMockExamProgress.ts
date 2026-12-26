import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { learningXpKeys } from '@inzpro/queries/modules/learning-xp/keys'
import { mockExamKeys } from '@inzpro/queries/modules/mock-exams/keys'
import { notificationKeys } from '@inzpro/queries/modules/notifications/keys'
import { writtenStudyKeys } from '@inzpro/queries/modules/written-study/keys'
import { useQueryClient } from '@tanstack/react-query'
import { useRefreshStreak } from '~platform/features/streak/hooks/useRefreshStreak'

export const useRefreshMockExamProgress = (userId: UserId) => {
  const client = useQueryClient()
  const refreshStreak = useRefreshStreak(userId)

  return (pathId: QualificationPathId, attemptId: MockExamAttemptId) =>
    Promise.all([
      client.invalidateQueries({
        queryKey: writtenStudyKeys.questionDetails(userId, pathId),
        refetchType: 'none',
      }),
      client.invalidateQueries({
        queryKey: writtenStudyKeys.progress(userId, pathId),
        refetchType: 'none',
      }),
      client.invalidateQueries({
        queryKey: mockExamKeys.path(userId, pathId),
        refetchType: 'none',
      }),
      client.invalidateQueries({
        queryKey: mockExamKeys.review(userId, pathId, attemptId),
        refetchType: 'none',
      }),
      refreshStreak(),
      client.invalidateQueries({ queryKey: learningXpKeys.account(userId) }),
      client.invalidateQueries({ queryKey: notificationKeys.account(userId) }),
    ])
}
