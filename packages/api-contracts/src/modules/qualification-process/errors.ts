import { Schema } from 'effect'
import {
  ConflictAnnotations,
  contractError,
  NotFoundAnnotations,
} from '~api-contracts/utils/api-error.js'

export class ChecklistNotCurrent extends Schema.TaggedError<
  ChecklistNotCurrent,
  { readonly brand: unique symbol }
>()(
  'ChecklistNotCurrent',
  contractError(
    'checklist_not_current',
    'This checklist belongs to an earlier exam session. Reload the guide.',
  ),
  ConflictAnnotations(),
) {}

export class ChecklistItemNotFound extends Schema.TaggedError<
  ChecklistItemNotFound,
  { readonly brand: unique symbol }
>()(
  'ChecklistItemNotFound',
  contractError('checklist_item_not_found', 'This checklist item does not exist for your chamber.'),
  NotFoundAnnotations(),
) {}
