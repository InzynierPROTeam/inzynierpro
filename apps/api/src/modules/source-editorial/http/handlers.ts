import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { accountWriteLimit, limitByUser } from '~api/lib/rate-limit.js'
import { failTransaction } from '~api/lib/transaction.js'
import {
  failLearningContentRead,
  failSourceWrite,
  referenceDocumentNotFound,
  sourceConflict,
} from '~api/modules/learning-content/http/errors.js'
import {
  failStaffRead,
  failStaffWrite,
  staffPermissionRequired,
} from '~api/modules/staff/http/errors.js'
import { failWork } from '~api/modules/work-items/http/errors.js'

import { analyzeEditionImpact, setCurrentEdition } from '../application/edition-impact.command.js'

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
