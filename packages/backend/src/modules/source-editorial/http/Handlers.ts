import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import {
  referenceDocumentNotFound,
  sourceConflict,
} from '~backend/modules/learning-content/http/Errors.js'
import { staffPermissionRequired } from '~backend/modules/staff/http/Errors.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { analyzeEditionImpact, setCurrentEdition } from '../application/EditionImpactCommand.js'

export const layer = HttpApiBuilder.group(ServerApi, 'SourceEditorial', handlers =>
  handlers
    .handle('AnalyzeEditionImpact', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => analyzeEditionImpact(user.id, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('SetCurrentEdition', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => setCurrentEdition(user.id, params.editionId)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          SourceConflict: () => sourceConflict,
        }),
      ),
    ),
)
