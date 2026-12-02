import type { GetMySubmissionsRequest } from '@inzpro/api-client/modules/submissions'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const submissionKeys = {
  all: ['submissions'] as const,
  account: (userId: UserId) => [...submissionKeys.all, 'account', userId] as const,
  getMySubmissionsInfinite: (userId: UserId, req: GetMySubmissionsRequest) =>
    [...submissionKeys.account(userId), 'getMySubmissionsInfinite', req] as const,
}
