import type {
  GetExamFeedbackRequest,
  GetMySubmissionsRequest,
} from '@inzpro/api-client/modules/submissions'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'

export const submissionKeys = {
  all: ['submissions'] as const,
  account: (userId: UserId) => [...submissionKeys.all, 'account', userId] as const,
  examFeedback: (userId: UserId, pathId: QualificationPathId) =>
    [...submissionKeys.account(userId), 'examFeedback', pathId] as const,
  getMySubmissionsInfinite: (userId: UserId, req: GetMySubmissionsRequest) =>
    [...submissionKeys.account(userId), 'getMySubmissionsInfinite', req] as const,
  getExamFeedback: (userId: UserId, req: GetExamFeedbackRequest) =>
    [
      ...submissionKeys.examFeedback(userId, req.params.qualificationPathId),
      'getExamFeedback',
      req,
    ] as const,
}
