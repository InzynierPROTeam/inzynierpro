import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  EditionInUse,
  ReferenceDocumentNotFound,
  SourceConflict,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as AnalyzeEditionImpactCommand from '../application/AnalyzeEditionImpactCommand.js'
import * as DiscardEditionCommand from '../application/DiscardEditionCommand.js'
import * as SetCurrentEditionCommand from '../application/SetCurrentEditionCommand.js'

export const layer = HttpApiBuilder.group(ServerApi, 'SourceEditorial', handlers =>
  handlers
    .handle('AnalyzeEditionImpact', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          AnalyzeEditionImpactCommand.execute({ actorId: user.id, editions: payload }),
        ),
        Effect.as({ id: payload.toEditionId }),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
          SourceConflict: () => Effect.fail(new SourceConflict()),
        }),
      ),
    )
    .handle('DiscardEdition', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          DiscardEditionCommand.execute({ actorId: user.id, editionId: params.editionId }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
          SourceConflict: () => Effect.fail(new SourceConflict()),
          EditionInUse: ({ reason }) => Effect.fail(new EditionInUse({ reason })),
        }),
      ),
    )
    .handle('SetCurrentEdition', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          SetCurrentEditionCommand.execute({ actorId: user.id, editionId: params.editionId }),
        ),
        Effect.as({ id: params.editionId }),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ReferenceDocumentNotFound: () => Effect.fail(new ReferenceDocumentNotFound()),
          SourceConflict: () => Effect.fail(new SourceConflict()),
        }),
      ),
    ),
)
