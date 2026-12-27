import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  ExamBlueprintRefused,
  ManagedExamBlueprintNotFound,
} from '@inzpro/api-contracts/modules/exam-blueprints/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as AssignExamBlueprintCommand from '../application/AssignExamBlueprintCommand.js'
import * as GetExamBlueprintOptionsQuery from '../application/GetExamBlueprintOptionsQuery.js'
import * as GetExamBlueprintPathPreviewQuery from '../application/GetExamBlueprintPathPreviewQuery.js'
import * as GetManagedExamBlueprintQuery from '../application/GetManagedExamBlueprintQuery.js'
import * as GetManagedExamBlueprintsQuery from '../application/GetManagedExamBlueprintsQuery.js'
import * as PublishExamBlueprintCommand from '../application/PublishExamBlueprintCommand.js'
import * as PublishExamBlueprintVersionCommand from '../application/PublishExamBlueprintVersionCommand.js'

export const layer = HttpApiBuilder.group(ServerApi, 'AdminExamBlueprints', handlers =>
  handlers
    .handle('GetManagedExamBlueprints', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetManagedExamBlueprintsQuery.execute({ actorId: user.id, page: query }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('GetExamBlueprintOptions', () =>
      CurrentUser.pipe(
        Effect.flatMap(user => GetExamBlueprintOptionsQuery.execute({ actorId: user.id })),
        Effect.map(({ paths, documents }) => ({
          documents,
          paths: paths.map(({ id, name }) => ({ id, name })),
        })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('GetManagedExamBlueprint', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetManagedExamBlueprintQuery.execute({ actorId: user.id, ...params }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ExamBlueprintNotFound: () => Effect.fail(new ManagedExamBlueprintNotFound()),
        }),
      ),
    )
    .handle('GetExamBlueprintPathPreview', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetExamBlueprintPathPreviewQuery.execute({ actorId: user.id, ...params }),
        ),
        Effect.map(preview => ({
          ...preview,
          violation: Option.getOrNull(preview.violation),
        })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ExamBlueprintNotFound: () => Effect.fail(new ManagedExamBlueprintNotFound()),
        }),
      ),
    )
    .handle('PublishExamBlueprint', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          PublishExamBlueprintCommand.execute({ actorId: user.id, draft: payload }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          InvalidExamBlueprint: ({ reason }) => Effect.fail(new ExamBlueprintRefused({ reason })),
        }),
      ),
    )
    .handle('PublishExamBlueprintVersion', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          PublishExamBlueprintVersionCommand.execute({
            actorId: user.id,
            blueprintId: params.blueprintId,
            draft: payload,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ExamBlueprintNotFound: () => Effect.fail(new ManagedExamBlueprintNotFound()),
          InvalidExamBlueprint: ({ reason }) => Effect.fail(new ExamBlueprintRefused({ reason })),
        }),
      ),
    )
    .handle('AssignExamBlueprint', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => AssignExamBlueprintCommand.execute({ actorId: user.id, ...params })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ExamBlueprintNotFound: () => Effect.fail(new ManagedExamBlueprintNotFound()),
          InvalidExamBlueprint: ({ reason }) => Effect.fail(new ExamBlueprintRefused({ reason })),
        }),
      ),
    ),
)
