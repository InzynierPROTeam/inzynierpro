import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { failTransaction } from '~backend/database/Transaction.js'
import {
  failLearningContentRead,
  failSourceWrite,
  referenceDocumentNotFound,
  sourceConflict,
} from '~backend/modules/learning-content/http/Errors.js'
import {
  failStaffRead,
  failStaffWrite,
  staffPermissionRequired,
} from '~backend/modules/staff/http/Errors.js'
import { failWork } from '~backend/modules/work-items/http/Errors.js'
import { accountWriteLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'

import { analyzeEditionImpact, setCurrentEdition } from '../application/EditionImpactCommand.js'

export const layer = HttpApiBuilder.group(Api, 'SourceEditorial', handlers =>
  handlers
    .handle('AnalyzeEditionImpact', ({ payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => analyzeEditionImpact(user.id, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          LearningContentReadError: failLearningContentRead,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          TransactionError: failTransaction,
          SourceConflict: () => sourceConflict,
          WorkError: failWork,
        }),
      ),
    )
    .handle('SetCurrentEdition', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => setCurrentEdition(user.id, params.editionId)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          LearningContentReadError: failLearningContentRead,
          LearningContentWriteError: failSourceWrite,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          TransactionError: failTransaction,
          SourceConflict: () => sourceConflict,
          WorkError: failWork,
        }),
      ),
    ),
)
