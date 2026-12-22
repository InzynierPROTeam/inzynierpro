import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~api/lib/cursor-pagination.js'
import { invalidCursor } from '~api/lib/invalid-cursor.js'
import { accountReadLimit, accountWriteLimit, limitByUser } from '~api/lib/rate-limit.js'
import { failTransaction } from '~api/lib/transaction.js'
import { failUserLock } from '~api/modules/identity/http/errors.js'
import { withContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.projection.js'
import { failPreparationRead, pathAccessDenied } from '~api/modules/preparation/http/errors.js'
import { getChecklistHistory } from '~api/modules/qualification-process/application/checklist-history.query.js'
import { openChecklist } from '~api/modules/qualification-process/application/open-checklist.command.js'
import { getProcessGuide } from '~api/modules/qualification-process/application/process-guide.query.js'
import { tickChecklistItem } from '~api/modules/qualification-process/application/tick-checklist-item.command.js'
import { untickChecklistItem } from '~api/modules/qualification-process/application/untick-checklist-item.command.js'

import {
  checklistItemNotFound,
  checklistNotCurrent,
  failQualificationProcessRead,
  failQualificationProcessWrite,
} from './errors.js'
import { processGuideContents, toProcessGuideDto, toQualificationChecklistDto } from './mappers.js'

const signedProcessGuideDto = withContentAssetAddresses(processGuideContents, toProcessGuideDto)

export const layer = HttpApiBuilder.group(Api, 'QualificationProcess', handlers =>
  handlers
    .handle('GetProcessGuide', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user => getProcessGuide(user.id, params.qualificationPathId)),
        ),
        Effect.flatMap(signedProcessGuideDto),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          QualificationProcessReadError: failQualificationProcessRead,
          PathPermissionDenied: () => pathAccessDenied,
        }),
      ),
    )
    .handle('OpenChecklist', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user => openChecklist(user.id, params.qualificationPathId)),
        ),
        Effect.map(toQualificationChecklistDto),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          UserLockError: failUserLock,
          QualificationProcessReadError: failQualificationProcessRead,
          QualificationProcessWriteError: failQualificationProcessWrite,
          PathPermissionDenied: () => pathAccessDenied,
          TransactionError: failTransaction,
        }),
      ),
    )
    .handle('TickChecklistItem', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            tickChecklistItem(
              user.id,
              params.qualificationPathId,
              params.checklistId,
              params.itemId,
            ),
          ),
        ),
        Effect.map(toQualificationChecklistDto),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          UserLockError: failUserLock,
          QualificationProcessReadError: failQualificationProcessRead,
          QualificationProcessWriteError: failQualificationProcessWrite,
          PathPermissionDenied: () => pathAccessDenied,
          ChecklistNotCurrent: () => checklistNotCurrent,
          ChecklistItemNotFound: () => checklistItemNotFound,
          TransactionError: failTransaction,
        }),
      ),
    )
    .handle('UntickChecklistItem', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            untickChecklistItem(
              user.id,
              params.qualificationPathId,
              params.checklistId,
              params.itemId,
            ),
          ),
        ),
        Effect.map(toQualificationChecklistDto),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          UserLockError: failUserLock,
          QualificationProcessReadError: failQualificationProcessRead,
          QualificationProcessWriteError: failQualificationProcessWrite,
          PathPermissionDenied: () => pathAccessDenied,
          ChecklistNotCurrent: () => checklistNotCurrent,
          ChecklistItemNotFound: () => checklistItemNotFound,
          TransactionError: failTransaction,
        }),
      ),
    )
    .handle('GetChecklistHistory', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            getChecklistHistory(user.id, params.qualificationPathId, query),
          ),
        ),
        Effect.map(page => mapCursorPage(page, toQualificationChecklistDto)),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          QualificationProcessReadError: failQualificationProcessRead,
          PathPermissionDenied: () => pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    ),
)
