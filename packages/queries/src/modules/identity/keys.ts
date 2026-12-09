import type {
  GetCurrentSessionRequest,
  GetLoginSessionsRequest,
} from '@inzpro/api-client/modules/identity'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const identityKeys = {
  all: ['identity'] as const,
  session: () => [...identityKeys.all, 'session'] as const,
  loginSessions: (userId: UserId) => [...identityKeys.all, 'loginSessions', userId] as const,
  getCurrentSession: (req: GetCurrentSessionRequest) =>
    [...identityKeys.session(), 'getCurrentSession', req] as const,
  getLoginSessionsInfinite: (userId: UserId, req: GetLoginSessionsRequest) =>
    [...identityKeys.loginSessions(userId), 'getLoginSessionsInfinite', req] as const,
}
