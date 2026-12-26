import { Schema } from 'effect'
import {
  ConflictAnnotations,
  NotFoundAnnotations,
  UnprocessableEntityAnnotations,
  contractError,
} from '~api-contracts/utils/api-error.js'

export class ManagedOralCategoryNotFound extends Schema.TaggedError<
  ManagedOralCategoryNotFound,
  { readonly brand: unique symbol }
>()(
  'ManagedOralCategoryNotFound',
  contractError('managed_oral_category_not_found', 'The oral category was not found.'),
  NotFoundAnnotations(),
) {}

export class OralCategoryHasQuestions extends Schema.TaggedError<
  OralCategoryHasQuestions,
  { readonly brand: unique symbol }
>()(
  'OralCategoryHasQuestions',
  contractError('oral_category_has_questions', 'A category with questions cannot be deleted.'),
  ConflictAnnotations(),
) {}

export class OralCategoryAssignmentInvalid extends Schema.TaggedError<
  OralCategoryAssignmentInvalid,
  { readonly brand: unique symbol }
>()(
  'OralCategoryAssignmentInvalid',
  contractError(
    'oral_category_assignment_invalid',
    'The paths or the order do not match the catalogue.',
  ),
  UnprocessableEntityAnnotations(),
) {}
