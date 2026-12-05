import type {
  GetLearningXpRequest,
  GetXpHistoryRequest,
} from '@inzpro/api-client/modules/learning-xp'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const learningXpKeys = {
  all: ['learning-xp'] as const,
  account: (userId: UserId) => [...learningXpKeys.all, 'account', userId] as const,
  getLearningXp: (userId: UserId, req: GetLearningXpRequest) =>
    [...learningXpKeys.account(userId), 'getLearningXp', req] as const,
  getXpHistoryInfinite: (userId: UserId, req: GetXpHistoryRequest) =>
    [...learningXpKeys.account(userId), 'getXpHistoryInfinite', req] as const,
}
