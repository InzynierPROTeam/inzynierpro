import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { accountWriteLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'
import { failTransaction } from '~backend/database/Transaction.js'
import { failUserLock } from '~backend/modules/identity/http/Errors.js'
import { failStudyWrite } from '~backend/modules/learning/http/Errors.js'
import { failMockExamWrite } from '~backend/modules/mock-exams/http/Errors.js'
import { resetPath } from '~backend/modules/path-reset/application/ResetPathCommand.js'
import {
  failPreparationRead,
  failPreparationWrite,
  pathAccessDenied,
} from '~backend/modules/preparation/http/Errors.js'
import { failQualificationProcessWrite } from '~backend/modules/qualification-process/http/Errors.js'

import { staleUserQualificationPath } from './Errors.js'

export const layer = HttpApiBuilder.group(Api, 'PathReset', handlers =>
  handlers.handle('ResetPath', ({ params, payload }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          resetPath(user.id, params.qualificationPathId, payload.expectedVersion),
        ),
      ),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PreparationWriteError: failPreparationWrite,
        UserLockError: failUserLock,
        StudyWriteError: failStudyWrite,
        MockExamWriteError: failMockExamWrite,
        QualificationProcessWriteError: failQualificationProcessWrite,
        PathPermissionDenied: () => pathAccessDenied,
        StaleUserQualificationPath: () => staleUserQualificationPath,
        TransactionError: failTransaction,
      }),
    ),
  ),
)
