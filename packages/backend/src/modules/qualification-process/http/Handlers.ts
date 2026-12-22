import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import { getChecklistHistory } from '~backend/modules/qualification-process/application/ChecklistHistoryQuery.js'
import { openChecklist } from '~backend/modules/qualification-process/application/OpenChecklistCommand.js'
import { getProcessGuide } from '~backend/modules/qualification-process/application/ProcessGuideQuery.js'
import { tickChecklistItem } from '~backend/modules/qualification-process/application/TickChecklistItemCommand.js'
import { untickChecklistItem } from '~backend/modules/qualification-process/application/UntickChecklistItemCommand.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import { checklistItemNotFound, checklistNotCurrent } from './Errors.js'
import { processGuideContents, toProcessGuideDto, toQualificationChecklistDto } from './Mappers.js'

const signedProcessGuideDto = withContentAssetAddresses(processGuideContents, toProcessGuideDto)

export const layer = HttpApiBuilder.group(ServerApi, 'QualificationProcess', handlers =>
  handlers
    .handle('GetProcessGuide', ({ params }) =>
      Effect.flatMap(CurrentUser, user =>
        getProcessGuide(user.id, params.qualificationPathId),
      ).pipe(
        Effect.flatMap(signedProcessGuideDto),
        Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
      ),
    )
    .handle('OpenChecklist', ({ params }) =>
      Effect.flatMap(CurrentUser, user => openChecklist(user.id, params.qualificationPathId)).pipe(
        Effect.map(toQualificationChecklistDto),
        Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
      ),
    )
    .handle('TickChecklistItem', ({ params }) =>
      Effect.flatMap(CurrentUser, user =>
        tickChecklistItem(user.id, params.qualificationPathId, params.checklistId, params.itemId),
      ).pipe(
        Effect.map(toQualificationChecklistDto),
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          ChecklistNotCurrent: () => checklistNotCurrent,
          ChecklistItemNotFound: () => checklistItemNotFound,
        }),
      ),
    )
    .handle('UntickChecklistItem', ({ params }) =>
      Effect.flatMap(CurrentUser, user =>
        untickChecklistItem(user.id, params.qualificationPathId, params.checklistId, params.itemId),
      ).pipe(
        Effect.map(toQualificationChecklistDto),
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          ChecklistNotCurrent: () => checklistNotCurrent,
          ChecklistItemNotFound: () => checklistItemNotFound,
        }),
      ),
    )
    .handle('GetChecklistHistory', ({ params, query }) =>
      Effect.flatMap(CurrentUser, user =>
        getChecklistHistory(user.id, params.qualificationPathId, query),
      ).pipe(
        Effect.map(page => mapCursorPage(page, toQualificationChecklistDto)),
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    ),
)
