import type {
  GetTeamMemberRequest,
  ListAccessHistoryRequest,
  ListTeamRequest,
} from '@inzpro/api-client/modules/staff'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const staffKeys = {
  all: ['staff'] as const,
  team: (userId: UserId) => [...staffKeys.all, 'team', userId] as const,
  listTeam: (userId: UserId, req: ListTeamRequest) =>
    [...staffKeys.team(userId), 'listTeam', req] as const,
  getTeamMember: (userId: UserId, req: GetTeamMemberRequest) =>
    [...staffKeys.team(userId), 'getTeamMember', req] as const,
  listAccessHistory: (userId: UserId, req: ListAccessHistoryRequest) =>
    [...staffKeys.team(userId), 'listAccessHistory', req] as const,
}
