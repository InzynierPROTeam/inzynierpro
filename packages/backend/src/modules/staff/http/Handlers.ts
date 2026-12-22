import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/database/OffsetPagination.js'
import { failTransaction } from '~backend/database/Transaction.js'
import {
  accountReadLimit,
  accountWriteLimit,
  limitByUser,
} from '~backend/runtime/http/RateLimit.js'

import { addTeamMember } from '../application/AddTeamMemberCommand.js'
import { changeTeamMemberAccess } from '../application/ChangeTeamMemberAccessCommand.js'
import { getTeamMember } from '../application/GetTeamMemberQuery.js'
import { listAccessHistory } from '../application/ListAccessHistoryQuery.js'
import { listStaffActivity } from '../application/ListStaffActivityQuery.js'
import { listTeam } from '../application/ListTeamQuery.js'
import { removeTeamMember } from '../application/RemoveTeamMemberCommand.js'
import {
  adminRoleRequired,
  failStaffRead,
  failStaffWrite,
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

export const layer = HttpApiBuilder.group(Api, 'Staff', handlers =>
  handlers
    .handle('ListStaffActivity', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          listStaffActivity(user.id, { ...query, actorId: Option.fromUndefinedOr(query.actorId) }),
        ),
        Effect.map(page => mapOffsetPage(page, toStaffActivityEntryDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
        }),
      ),
    )
    .handle('ListTeam', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listTeam(user.id, query)),
        Effect.map(page => mapOffsetPage(page, toTeamMemberDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
        }),
      ),
    )
    .handle('GetTeamMember', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getTeamMember(user.id, params.userId)),
        Effect.map(toTeamMemberDto),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          TeamMemberMissing: () => teamMemberNotFound,
          StaffReadError: failStaffRead,
        }),
      ),
    )
    .handle('AddTeamMember', ({ payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          addTeamMember(user.id, payload.email, toStaffAccess(payload.access)),
        ),
        Effect.map(toTeamMemberDto),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          AdminRoleMissing: () => adminRoleRequired,
          StaffAccountMissing: () => staffAccountNotFound,
          TeamMemberPresent: () => teamMemberExists,
          TeamMemberMissing: failStaffWrite,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          TransactionError: failTransaction,
        }),
      ),
    )
    .handle('ChangeTeamMemberAccess', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          changeTeamMemberAccess(user.id, params.userId, toStaffAccess(payload.access)),
        ),
        Effect.map(toTeamMemberDto),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          AdminRoleMissing: () => adminRoleRequired,
          TeamMemberMissing: () => teamMemberNotFound,
          LastAdmin: () => lastAdminRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          TransactionError: failTransaction,
        }),
      ),
    )
    .handle('RemoveTeamMember', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => removeTeamMember(user.id, params.userId)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          AdminRoleMissing: () => adminRoleRequired,
          TeamMemberMissing: () => teamMemberNotFound,
          LastAdmin: () => lastAdminRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          TransactionError: failTransaction,
        }),
      ),
    )
    .handle('ListAccessHistory', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listAccessHistory(user.id, params.userId, query)),
        Effect.map(page => mapOffsetPage(page, toAccessHistoryEntryDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          TeamMemberMissing: () => teamMemberNotFound,
          StaffReadError: failStaffRead,
        }),
      ),
    ),
)
