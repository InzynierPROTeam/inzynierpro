import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { AccessHistorySortColumn, TeamSortColumn } from '@inzpro/domain/modules/staff/team'
import { Context, type Effect, type Option } from 'effect'
import type { OffsetPage, OffsetPageRequest } from '~api/lib/offset-pagination.js'

import type { AccessHistoryEntry, TeamMember } from '../domain/staff.model.js'
import type { StaffReadError } from './errors.js'

export type TeamPageRequest = OffsetPageRequest<TeamSortColumn> & {
  readonly search?: string | undefined
}

export type AccessHistoryPageRequest = OffsetPageRequest<AccessHistorySortColumn>

export class TeamReader extends Context.Service<
  TeamReader,
  {
    readonly members: (
      request: TeamPageRequest,
    ) => Effect.Effect<OffsetPage<TeamMember>, StaffReadError>
    readonly member: (userId: UserId) => Effect.Effect<Option.Option<TeamMember>, StaffReadError>
    readonly accessHistory: (
      userId: UserId,
      request: AccessHistoryPageRequest,
    ) => Effect.Effect<OffsetPage<AccessHistoryEntry>, StaffReadError>
  }
>()('api/modules/staff/TeamReader') {}
