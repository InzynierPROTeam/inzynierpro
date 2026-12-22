import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/database/OffsetPagination.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { addTeamMember } from '../application/AddTeamMemberCommand.js'
import { changeTeamMemberAccess } from '../application/ChangeTeamMemberAccessCommand.js'
import { getTeamMember } from '../application/GetTeamMemberQuery.js'
import { listAccessHistory } from '../application/ListAccessHistoryQuery.js'
import { listStaffActivity } from '../application/ListStaffActivityQuery.js'
import { listTeam } from '../application/ListTeamQuery.js'
import { removeTeamMember } from '../application/RemoveTeamMemberCommand.js'
import {
  adminRoleRequired,
  lastAdminRequired,
  staffAccountNotFound,
  staffPermissionRequired,
  teamMemberExists,
  teamMemberNotFound,
} from './Errors.js'
import {
  toAccessHistoryEntryDto,
  toStaffActivityEntryDto,
  toStaffAccess,
  toTeamMemberDto,
} from './Mappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'Staff', handlers =>
  handlers
    .handle('ListStaffActivity', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          listStaffActivity(user.id, { ...query, actorId: Option.fromUndefinedOr(query.actorId) }),
        ),
        Effect.map(page => mapOffsetPage(page, toStaffActivityEntryDto)),
        Effect.catchTags({ StaffPermissionMissing: () => staffPermissionRequired }),
      ),
    )
    .handle('ListTeam', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listTeam(user.id, query)),
        Effect.map(page => mapOffsetPage(page, toTeamMemberDto)),
        Effect.catchTags({ StaffPermissionMissing: () => staffPermissionRequired }),
      ),
    )
    .handle('GetTeamMember', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => getTeamMember(user.id, params.userId)),
        Effect.map(toTeamMemberDto),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          TeamMemberMissing: () => teamMemberNotFound,
        }),
      ),
    )
    .handle('AddTeamMember', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          addTeamMember(user.id, payload.email, toStaffAccess(payload.access)),
        ),
        Effect.map(toTeamMemberDto),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          AdminRoleMissing: () => adminRoleRequired,
          StaffAccountMissing: () => staffAccountNotFound,
          TeamMemberPresent: () => teamMemberExists,
        }),
      ),
    )
    .handle('ChangeTeamMemberAccess', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          changeTeamMemberAccess(user.id, params.userId, toStaffAccess(payload.access)),
        ),
        Effect.map(toTeamMemberDto),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          AdminRoleMissing: () => adminRoleRequired,
          TeamMemberMissing: () => teamMemberNotFound,
          LastAdmin: () => lastAdminRequired,
        }),
      ),
    )
    .handle('RemoveTeamMember', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => removeTeamMember(user.id, params.userId)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          AdminRoleMissing: () => adminRoleRequired,
          TeamMemberMissing: () => teamMemberNotFound,
          LastAdmin: () => lastAdminRequired,
        }),
      ),
    )
    .handle('ListAccessHistory', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listAccessHistory(user.id, params.userId, query)),
        Effect.map(page => mapOffsetPage(page, toAccessHistoryEntryDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          TeamMemberMissing: () => teamMemberNotFound,
        }),
      ),
    ),
)
