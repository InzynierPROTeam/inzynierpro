import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  AdminRoleRequired,
  LastAdminRequired,
  StaffAccountNotFound,
  StaffPermissionRequired,
  TeamMemberExists,
  TeamMemberNotFound,
} from '@inzpro/api-contracts/modules/staff/errors'
import type { TeamAccess } from '@inzpro/api-contracts/modules/staff/requests'
import type { UserAccess } from '@inzpro/domain/common/permission'
import { adminRole } from '@inzpro/domain/common/role'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/database/OffsetPagination.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as AddTeamMemberCommand from '../application/AddTeamMemberCommand.js'
import * as ChangeTeamMemberAccessCommand from '../application/ChangeTeamMemberAccessCommand.js'
import * as GetTeamMemberQuery from '../application/GetTeamMemberQuery.js'
import * as ListAccessHistoryQuery from '../application/ListAccessHistoryQuery.js'
import * as ListStaffActivityQuery from '../application/ListStaffActivityQuery.js'
import * as ListTeamQuery from '../application/ListTeamQuery.js'
import * as RemoveTeamMemberCommand from '../application/RemoveTeamMemberCommand.js'
import * as TeamMemberLookup from '../application/TeamMemberLookup.js'
import * as StaffResponseMapper from './StaffResponseMapper.js'

const toAccess = (access: TeamAccess): UserAccess =>
  access.role === adminRole ? { role: access.role, permissions: [] } : access

export const layer = HttpApiBuilder.group(ServerApi, 'Staff', handlers =>
  handlers
    .handle('ListStaffActivity', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListStaffActivityQuery.execute({
            actorId: user.id,
            page: { ...query, actorId: Option.fromUndefinedOr(query.actorId) },
          }),
        ),
        Effect.map(page => mapOffsetPage(page, StaffResponseMapper.toActivityResponse)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListTeam', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => ListTeamQuery.execute({ actorId: user.id, page: query })),
        Effect.map(page => mapOffsetPage(page, StaffResponseMapper.toResponse)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('GetTeamMember', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetTeamMemberQuery.execute({ actorId: user.id, userId: params.userId }),
        ),
        Effect.map(StaffResponseMapper.toResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          TeamMemberMissing: () => Effect.fail(new TeamMemberNotFound()),
        }),
      ),
    )
    .handle('AddTeamMember', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          AddTeamMemberCommand.execute({
            actorId: user.id,
            email: payload.email,
            access: toAccess(payload.access),
          }),
        ),
        Effect.flatMap(TeamMemberLookup.requireTeamMember),
        Effect.map(StaffResponseMapper.toResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          AdminRoleMissing: () => Effect.fail(new AdminRoleRequired()),
          StaffAccountMissing: () => Effect.fail(new StaffAccountNotFound()),
          TeamMemberPresent: () => Effect.fail(new TeamMemberExists()),
          TeamMemberMissing: () => Effect.fail(new StaffAccountNotFound()),
        }),
      ),
    )
    .handle('ChangeTeamMemberAccess', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ChangeTeamMemberAccessCommand.execute({
            actorId: user.id,
            userId: params.userId,
            access: toAccess(payload.access),
          }),
        ),
        Effect.andThen(TeamMemberLookup.requireTeamMember(params.userId)),
        Effect.map(StaffResponseMapper.toResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          AdminRoleMissing: () => Effect.fail(new AdminRoleRequired()),
          TeamMemberMissing: () => Effect.fail(new TeamMemberNotFound()),
          LastAdmin: () => Effect.fail(new LastAdminRequired()),
        }),
      ),
    )
    .handle('RemoveTeamMember', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          RemoveTeamMemberCommand.execute({ actorId: user.id, userId: params.userId }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          AdminRoleMissing: () => Effect.fail(new AdminRoleRequired()),
          TeamMemberMissing: () => Effect.fail(new TeamMemberNotFound()),
          LastAdmin: () => Effect.fail(new LastAdminRequired()),
        }),
      ),
    )
    .handle('ListAccessHistory', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListAccessHistoryQuery.execute({
            actorId: user.id,
            userId: params.userId,
            page: query,
          }),
        ),
        Effect.map(page => mapOffsetPage(page, StaffResponseMapper.toAccessHistoryResponse)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          TeamMemberMissing: () => Effect.fail(new TeamMemberNotFound()),
        }),
      ),
    ),
)
