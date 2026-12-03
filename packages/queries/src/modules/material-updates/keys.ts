import type {
  GetChangedOralQuestionsRequest,
  GetChangedWrittenQuestionsRequest,
} from '@inzpro/api-client/modules/material-updates'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const materialUpdateKeys = {
  all: ['material-updates'] as const,
  account: (userId: UserId) => [...materialUpdateKeys.all, 'account', userId] as const,
  getChangedWrittenQuestionsInfinite: (userId: UserId, req: GetChangedWrittenQuestionsRequest) =>
    [...materialUpdateKeys.account(userId), 'getChangedWrittenQuestionsInfinite', req] as const,
  getChangedOralQuestionsInfinite: (userId: UserId, req: GetChangedOralQuestionsRequest) =>
    [...materialUpdateKeys.account(userId), 'getChangedOralQuestionsInfinite', req] as const,
}
