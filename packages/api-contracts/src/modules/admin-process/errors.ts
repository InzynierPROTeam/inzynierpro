import { Schema } from 'effect'
import { ConflictAnnotations, contractError } from '~api-contracts/utils/api-error.js'

export class ProcessStageCodeExists extends Schema.TaggedError<
  ProcessStageCodeExists,
  { readonly brand: unique symbol }
>()(
  'ProcessStageCodeExists',
  contractError('process_stage_code_exists', 'A stage with this code exists.'),
  ConflictAnnotations(),
) {}

export class ProcessStageOrderExists extends Schema.TaggedError<
  ProcessStageOrderExists,
  { readonly brand: unique symbol }
>()(
  'ProcessStageOrderExists',
  contractError('process_stage_order_exists', 'Another stage has this order.'),
  ConflictAnnotations(),
) {}

export class ChecklistOrderExists extends Schema.TaggedError<
  ChecklistOrderExists,
  { readonly brand: unique symbol }
>()(
  'ChecklistOrderExists',
  contractError('checklist_order_exists', 'Another checklist item has this order.'),
  ConflictAnnotations(),
) {}
