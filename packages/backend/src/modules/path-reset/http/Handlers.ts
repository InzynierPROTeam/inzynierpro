import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { accountWriteLimit, limitByUser } from '~api/lib/rate-limit.js'
import { failTransaction } from '~api/lib/transaction.js'
import { failUserLock } from '~api/modules/identity/http/errors.js'
import { failStudyWrite } from '~api/modules/learning/http/errors.js'
import { failMockExamWrite } from '~api/modules/mock-exams/http/errors.js'
import { resetPath } from '~api/modules/path-reset/application/reset-path.command.js'
import {
  failPreparationRead,
  failPreparationWrite,
  pathAccessDenied,
} from '~api/modules/preparation/http/errors.js'
import { failQualificationProcessWrite } from '~api/modules/qualification-process/http/errors.js'

import { staleUserQualificationPath } from './errors.js'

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
