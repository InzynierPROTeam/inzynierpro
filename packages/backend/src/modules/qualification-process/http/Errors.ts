import {
  ChecklistItemNotFound,
  ChecklistNotCurrent,
} from '@inzpro/api-contracts/modules/qualification-process/errors'
import { Effect } from 'effect'
import { logAndFailInternalServerError } from '~backend/runtime/http/InternalServerError.js'

export const failQualificationProcessRead = logAndFailInternalServerError(
  'Could not read the qualification process.',
)

export const failQualificationProcessWrite = logAndFailInternalServerError(
  'Could not save the qualification checklist.',
)

export const checklistNotCurrent = Effect.fail(
  new ChecklistNotCurrent({
    type: 'checklist_not_current',
    message: 'This checklist belongs to an earlier exam session. Reload the guide.',
  }),
)

export const checklistItemNotFound = Effect.fail(
  new ChecklistItemNotFound({
    type: 'checklist_item_not_found',
    message: 'This checklist item does not exist for your chamber.',
  }),
)
