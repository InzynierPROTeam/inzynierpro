import { Schema } from 'effect'
import {
  ConflictAnnotations,
  errorFields,
  NotFoundAnnotations,
} from '~api-contracts/utils/api-error.js'

export class ChecklistNotCurrent extends Schema.TaggedError<
  ChecklistNotCurrent,
  { readonly brand: unique symbol }
>()('ChecklistNotCurrent', errorFields('checklist_not_current'), ConflictAnnotations()) {}

export class ChecklistItemNotFound extends Schema.TaggedError<
  ChecklistItemNotFound,
  { readonly brand: unique symbol }
>()('ChecklistItemNotFound', errorFields('checklist_item_not_found'), NotFoundAnnotations()) {}
