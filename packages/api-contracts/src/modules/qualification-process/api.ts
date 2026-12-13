import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { PathAccessDenied } from '~api-contracts/modules/preparation/errors.js'
import { PathParams } from '~api-contracts/modules/preparation/requests.js'
import {
  InternalServerError,
  InvalidRequest,
  RateLimitExceeded,
} from '~api-contracts/utils/api-error.js'
import { CursorPagination } from '~api-contracts/utils/pagination.js'

import { ChecklistItemNotFound, ChecklistNotCurrent } from './errors.js'
import { ChecklistItemParams } from './requests.js'
import {
  ChecklistHistoryResponse,
  ProcessGuideResponse,
  QualificationChecklist,
} from './responses.js'

export const GetProcessGuideEndpoint = HttpApiEndpoint.get(
  'GetProcessGuide',
  '/paths/:qualificationPathId/guide',
  {
    params: PathParams,
    success: ProcessGuideResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const OpenChecklistEndpoint = HttpApiEndpoint.get(
  'OpenChecklist',
  '/paths/:qualificationPathId/checklist',
  {
    params: PathParams,
    success: QualificationChecklist,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const TickChecklistItemEndpoint = HttpApiEndpoint.put(
  'TickChecklistItem',
  '/paths/:qualificationPathId/checklists/:checklistId/items/:itemId/tick',
  {
    params: ChecklistItemParams,
    success: QualificationChecklist,
    error: [
      InternalServerError,
      RateLimitExceeded,
      PathAccessDenied,
      ChecklistNotCurrent,
      ChecklistItemNotFound,
    ],
  },
)

export const UntickChecklistItemEndpoint = HttpApiEndpoint.delete(
  'UntickChecklistItem',
  '/paths/:qualificationPathId/checklists/:checklistId/items/:itemId/tick',
  {
    params: ChecklistItemParams,
    success: QualificationChecklist,
    error: [
      InternalServerError,
      RateLimitExceeded,
      PathAccessDenied,
      ChecklistNotCurrent,
      ChecklistItemNotFound,
    ],
  },
)

export const GetChecklistHistoryEndpoint = HttpApiEndpoint.get(
  'GetChecklistHistory',
  '/paths/:qualificationPathId/checklists',
  {
    params: PathParams,
    query: CursorPagination,
    success: ChecklistHistoryResponse,
    error: [InternalServerError, RateLimitExceeded, InvalidRequest, PathAccessDenied],
  },
)

export const QualificationProcessApi = HttpApiGroup.make('QualificationProcess')
  .add(GetProcessGuideEndpoint)
  .add(OpenChecklistEndpoint)
  .add(TickChecklistItemEndpoint)
  .add(UntickChecklistItemEndpoint)
  .add(GetChecklistHistoryEndpoint)
  .middleware(Authentication)
  .prefix('/qualification-process')
