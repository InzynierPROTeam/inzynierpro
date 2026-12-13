import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Context, Effect, Layer, Option, Redacted } from 'effect'
import { Mac } from 'effect/crypto'
import { HttpServerRequest } from 'effect/http'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~api/lib/offset-pagination.js'
import {
  accountReadLimit,
  accountWriteLimit,
  adminBootstrapLimit,
  limitByClient,
  limitByUser,
} from '~api/lib/rate-limit.js'
import { failTransaction, TransactionLive } from '~api/lib/transaction.js'

import { addTeamMember } from '../application/add-team-member.command.js'
import { bootstrapStaff } from '../application/bootstrap-staff.command.js'
import { changeTeamMemberAccess } from '../application/change-team-member-access.command.js'
import { getTeamMember } from '../application/get-team-member.query.js'
import { listAccessHistory } from '../application/list-access-history.query.js'
import { listStaffActivity } from '../application/list-staff-activity.query.js'
import { listTeam } from '../application/list-team.query.js'
import { removeTeamMember } from '../application/remove-team-member.command.js'
import { StaffReaderLive } from '../infrastructure/staff.reader.postgres.js'
import { StaffRepositoryLive } from '../infrastructure/staff.repository.postgres.js'
import { TeamReaderLive } from '../infrastructure/team.reader.postgres.js'
import {
  adminRoleRequired,
  failStaffRead,
  failStaffWrite,
  lastAdminRequired,
  staffAccountNotFound,
  staffBootstrapClosed,
  staffBootstrapTokenInvalid,
  staffBootstrapUnavailable,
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

export const AdminBootstrapToken = Context.Reference<Option.Option<Redacted.Redacted>>(
  'api/modules/staff/AdminBootstrapToken',
  { defaultValue: Option.none },
)

const isBearerOf = (authorization: string | undefined, token: Redacted.Redacted) => {
  const encoder = new TextEncoder()

  return Mac.timingSafeEqual(
    encoder.encode(authorization ?? ''),
    encoder.encode(`Bearer ${Redacted.value(token)}`),
  )
}

export const StaffLive = HttpApiBuilder.group(Api, 'Staff', handlers =>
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

export const StaffBootstrapLive = HttpApiBuilder.group(Api, 'StaffBootstrap', handlers =>
  handlers.handle('BootstrapStaff', ({ payload }) =>
    Effect.gen(function* () {
      const token = yield* AdminBootstrapToken

      if (Option.isNone(token)) {
        return yield* staffBootstrapUnavailable
      }

      yield* limitByClient(adminBootstrapLimit)

      const request = yield* HttpServerRequest.HttpServerRequest

      if (!isBearerOf(request.headers.authorization, token.value)) {
        return yield* staffBootstrapTokenInvalid
      }

      return yield* bootstrapStaff(payload.email)
    }).pipe(
      Effect.catchTags({
        StaffAccountMissing: () => staffAccountNotFound,
        StaffAlreadyBootstrapped: () => staffBootstrapClosed,
        StaffReadError: failStaffRead,
        StaffWriteError: failStaffWrite,
        TransactionError: failTransaction,
      }),
    ),
  ),
)

export const StaffRequestServices = Layer.mergeAll(
  TransactionLive,
  StaffReaderLive,
  StaffRepositoryLive,
  TeamReaderLive,
)
