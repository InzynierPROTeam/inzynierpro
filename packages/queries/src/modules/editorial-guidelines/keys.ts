import type {
  GetCurrentGuidelinesRequest,
  GetGuidelinesVersionRequest,
  ListGuidelinesVersionsRequest,
} from '@inzpro/api-client/modules/editorial-guidelines'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const editorialGuidelinesKeys = {
  all: ['editorial-guidelines'] as const,
  account: (userId: UserId) => [...editorialGuidelinesKeys.all, userId] as const,
  current: (userId: UserId, req: GetCurrentGuidelinesRequest) =>
    [...editorialGuidelinesKeys.account(userId), 'current', req] as const,
  versions: (userId: UserId, req: ListGuidelinesVersionsRequest) =>
    [...editorialGuidelinesKeys.account(userId), 'versions', req] as const,
  version: (userId: UserId, req: GetGuidelinesVersionRequest) =>
    [...editorialGuidelinesKeys.account(userId), 'version', req] as const,
}
