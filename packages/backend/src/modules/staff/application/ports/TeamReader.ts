import type { OffsetPage } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { occurredAtColumn } from '@inzpro/domain/modules/staff/staff-activity'
import type { AccessHistorySortColumn, TeamSortColumn } from '@inzpro/domain/modules/staff/team'
import { Context, type Effect, type Option } from 'effect'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  StoredAccessHistoryEntry,
  StoredActivityEntry,
  TeamMember,
} from '../../domain/TeamMember.js'

export type TeamPageRequest = OffsetPageRequest<TeamSortColumn> & {
  readonly search?: string | undefined
}

export type AccessHistoryPageRequest = OffsetPageRequest<AccessHistorySortColumn>

export type StaffActivityPageRequest = OffsetPageRequest<typeof occurredAtColumn> & {
  readonly actorId: Option.Option<UserId>
}

export class TeamReader extends Context.Service<
  TeamReader,
  {
    readonly findMemberPage: (
      request: TeamPageRequest,
    ) => Effect.Effect<OffsetPage<TeamMember>, InfrastructureError>
    readonly findMember: (
      userId: UserId,
    ) => Effect.Effect<Option.Option<TeamMember>, InfrastructureError>
    readonly findActivityPage: (
      request: StaffActivityPageRequest,
    ) => Effect.Effect<OffsetPage<StoredActivityEntry>, InfrastructureError>
    readonly findAccessHistoryPage: (
      userId: UserId,
      request: AccessHistoryPageRequest,
    ) => Effect.Effect<OffsetPage<StoredAccessHistoryEntry>, InfrastructureError>
  }
>()('backend/staff/TeamReader') {}
