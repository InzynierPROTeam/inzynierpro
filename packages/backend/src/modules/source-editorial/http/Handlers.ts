import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { analyzeEditionImpact, setCurrentEdition } from '../application/EditionImpactCommand.js'
import { referenceDocumentNotFound, sourceConflict } from './Errors.js'

export const layer = HttpApiBuilder.group(ServerApi, 'SourceEditorial', handlers =>
  handlers
    .handle('AnalyzeEditionImpact', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => analyzeEditionImpact(user.id, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ReferenceDocumentNotFound: () => referenceDocumentNotFound,
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('SetCurrentEdition', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => setCurrentEdition(user.id, params.editionId)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ReferenceDocumentNotFound: () => referenceDocumentNotFound,
          SourceConflict: () => sourceConflict,
        }),
      ),
    ),
)
