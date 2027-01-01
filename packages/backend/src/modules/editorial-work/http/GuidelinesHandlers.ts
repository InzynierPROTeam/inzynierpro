import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  GuidelinesChanged,
  GuidelinesVersionNotFound,
} from '@inzpro/api-contracts/modules/editorial-guidelines/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as GetGuidelinesQuery from '../application/guidelines/GetGuidelinesQuery.js'
import * as ListGuidelinesVersionsQuery from '../application/guidelines/ListGuidelinesVersionsQuery.js'
import * as SaveGuidelinesCommand from '../application/guidelines/SaveGuidelinesCommand.js'
import * as GuidelinesResponseMapper from './GuidelinesResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'EditorialGuidelines', handlers =>
  handlers
    .handle('ListGuidelinesVersions', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListGuidelinesVersionsQuery.execute({ actorId: user.id, kind: params.kind, page: query }),
        ),
        Effect.map(page => mapOffsetPage(page, GuidelinesResponseMapper.toSummaryResponse)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('GetCurrentGuidelines', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetGuidelinesQuery.execute({
            actorId: user.id,
            kind: params.kind,
            number: Option.none(),
          }),
        ),
        Effect.map(GuidelinesResponseMapper.toResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          GuidelinesVersionNotFound: () => Effect.succeed(null),
        }),
      ),
    )
    .handle('GetGuidelinesVersion', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetGuidelinesQuery.execute({
            actorId: user.id,
            kind: params.kind,
            number: Option.some(params.number),
          }),
        ),
        Effect.map(GuidelinesResponseMapper.toResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          GuidelinesVersionNotFound: () => Effect.fail(new GuidelinesVersionNotFound()),
        }),
      ),
    )
    .handle('SaveEditorialGuidelines', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          SaveGuidelinesCommand.execute({ actorId: user.id, kind: params.kind, ...payload }),
        ),
        Effect.map(GuidelinesResponseMapper.toResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          GuidelinesChanged: () => Effect.fail(new GuidelinesChanged()),
        }),
      ),
    ),
)
