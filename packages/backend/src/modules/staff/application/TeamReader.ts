import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { occurredAtColumn } from '@inzpro/domain/modules/staff/staff-activity'
import type { AccessHistorySortColumn, TeamSortColumn } from '@inzpro/domain/modules/staff/team'
import { Context, type Effect, type Option } from 'effect'
import type { OffsetPage, OffsetPageRequest } from '~backend/database/OffsetPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { AccessHistoryEntry, TeamMember, StaffActivityEntry } from '../domain/StaffModel.js'

export type TeamPageRequest = OffsetPageRequest<TeamSortColumn> & {
  readonly search?: string | undefined
}

export type AccessHistoryPageRequest = OffsetPageRequest<AccessHistorySortColumn>

export type StaffActivityRequest = OffsetPageRequest<typeof occurredAtColumn> & {
  readonly actorId: Option.Option<UserId>
}

export class TeamReader extends Context.Service<
  TeamReader,
  {
    readonly activity: (
      request: StaffActivityRequest,
    ) => Effect.Effect<OffsetPage<StaffActivityEntry>, InfrastructureError>
    readonly members: (
      request: TeamPageRequest,
    ) => Effect.Effect<OffsetPage<TeamMember>, InfrastructureError>
    readonly member: (
      userId: UserId,
    ) => Effect.Effect<Option.Option<TeamMember>, InfrastructureError>
    readonly accessHistory: (
      userId: UserId,
      request: AccessHistoryPageRequest,
    ) => Effect.Effect<OffsetPage<AccessHistoryEntry>, InfrastructureError>
  }
>()('api/modules/staff/TeamReader') {}
