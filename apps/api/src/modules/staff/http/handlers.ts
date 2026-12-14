import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~api/lib/offset-pagination.js'
import { accountReadLimit, accountWriteLimit, limitByUser } from '~api/lib/rate-limit.js'
import { failTransaction } from '~api/lib/transaction.js'

import { addTeamMember } from '../application/add-team-member.command.js'
import { changeTeamMemberAccess } from '../application/change-team-member-access.command.js'
import { getTeamMember } from '../application/get-team-member.query.js'
import { listAccessHistory } from '../application/list-access-history.query.js'
import { listStaffActivity } from '../application/list-staff-activity.query.js'
import { listTeam } from '../application/list-team.query.js'
import { removeTeamMember } from '../application/remove-team-member.command.js'
import {
  adminRoleRequired,
  failStaffRead,
  failStaffWrite,
  lastAdminRequired,
  staffAccountNotFound,
  staffPermissionRequired,
  teamMemberExists,
  teamMemberNotFound,
} from './errors.js'
import {
  toAccessHistoryEntryDto,
  toStaffActivityEntryDto,
  toStaffAccess,
  toTeamMemberDto,
} from './mappers.js'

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
