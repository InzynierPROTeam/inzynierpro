import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import {
  ChecklistItemNotFound,
  ChecklistNotCurrent,
} from '@inzpro/api-contracts/modules/qualification-process/errors'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as GetChecklistHistoryQuery from '../application/GetChecklistHistoryQuery.js'
import * as GetProcessGuideQuery from '../application/GetProcessGuideQuery.js'
import * as OpenChecklistCommand from '../application/OpenChecklistCommand.js'
import * as TickChecklistItemCommand from '../application/TickChecklistItemCommand.js'
import * as UntickChecklistItemCommand from '../application/UntickChecklistItemCommand.js'
import * as QualificationProcessResponseMapper from './QualificationProcessResponseMapper.js'

const signedGuideResponse = withContentAssetAddresses(
  QualificationProcessResponseMapper.guideContents,
  QualificationProcessResponseMapper.toProcessGuideResponse,
)

export const layer = HttpApiBuilder.group(ServerApi, 'QualificationProcess', handlers =>
  handlers
    .handle('GetProcessGuide', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetProcessGuideQuery.execute({ userId: user.id, pathId: params.qualificationPathId }),
        ),
        Effect.flatMap(signedGuideResponse),
        Effect.catchTags({ PathPermissionDenied: () => Effect.fail(new PathAccessDenied()) }),
      ),
    )
    .handle('OpenChecklist', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          OpenChecklistCommand.execute({ userId: user.id, pathId: params.qualificationPathId }),
        ),
        Effect.map(QualificationProcessResponseMapper.toChecklistResponse),
        Effect.catchTags({ PathPermissionDenied: () => Effect.fail(new PathAccessDenied()) }),
      ),
    )
    .handle('TickChecklistItem', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          TickChecklistItemCommand.execute({
            userId: user.id,
            pathId: params.qualificationPathId,
            checklistId: params.checklistId,
            itemId: params.itemId,
          }),
        ),
        Effect.map(QualificationProcessResponseMapper.toChecklistResponse),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          ChecklistNotCurrent: () => Effect.fail(new ChecklistNotCurrent()),
          ChecklistItemNotFound: () => Effect.fail(new ChecklistItemNotFound()),
        }),
      ),
    )
    .handle('UntickChecklistItem', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          UntickChecklistItemCommand.execute({
            userId: user.id,
            pathId: params.qualificationPathId,
            checklistId: params.checklistId,
            itemId: params.itemId,
          }),
        ),
        Effect.map(QualificationProcessResponseMapper.toChecklistResponse),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          ChecklistNotCurrent: () => Effect.fail(new ChecklistNotCurrent()),
          ChecklistItemNotFound: () => Effect.fail(new ChecklistItemNotFound()),
        }),
      ),
    )
    .handle('GetChecklistHistory', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetChecklistHistoryQuery.execute({
            userId: user.id,
            pathId: params.qualificationPathId,
            page: query,
          }),
        ),
        Effect.map(page =>
          mapCursorPage(page, QualificationProcessResponseMapper.toChecklistResponse),
        ),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          InvalidCursor: () => invalidCursor,
        }),
      ),
    ),
)
