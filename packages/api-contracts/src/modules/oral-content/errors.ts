import { Schema } from 'effect'
import {
  BadRequestAnnotations,
  ConflictAnnotations,
  NotFoundAnnotations,
  UnprocessableEntityAnnotations,
  errorFields,
} from '~api-contracts/utils/api-error.js'

export class OralQuestionNotFound extends Schema.TaggedError<
  OralQuestionNotFound,
  { readonly brand: unique symbol }
>()('OralQuestionNotFound', errorFields('oral_question_not_found'), NotFoundAnnotations()) {}

export class OralCategoryNotFound extends Schema.TaggedError<
  OralCategoryNotFound,
  { readonly brand: unique symbol }
>()('OralCategoryNotFound', errorFields('oral_category_not_found'), NotFoundAnnotations()) {}

export class OralDraftConflict extends Schema.TaggedError<
  OralDraftConflict,
  { readonly brand: unique symbol }
>()('OralDraftConflict', errorFields('oral_draft_conflict'), ConflictAnnotations()) {}

export class OralDraftNotVerified extends Schema.TaggedError<
  OralDraftNotVerified,
  { readonly brand: unique symbol }
>()('OralDraftNotVerified', errorFields('oral_draft_not_verified'), ConflictAnnotations()) {}

export class OralRevisionNotWithdrawable extends Schema.TaggedError<
  OralRevisionNotWithdrawable,
  { readonly brand: unique symbol }
>()(
  'OralRevisionNotWithdrawable',
  errorFields('oral_revision_not_withdrawable'),
  ConflictAnnotations(),
) {}

export class OralStructureInvalid extends Schema.TaggedError<
  OralStructureInvalid,
  { readonly brand: unique symbol }
>()('OralStructureInvalid', errorFields('oral_structure_invalid'), BadRequestAnnotations()) {}

export class OralDraftContentInvalid extends Schema.TaggedError<
  OralDraftContentInvalid,
  { readonly brand: unique symbol }
>()(
  'OralDraftContentInvalid',
  errorFields('oral_draft_content_invalid'),
  UnprocessableEntityAnnotations(),
) {}

export class OralDraftVerificationMismatch extends Schema.TaggedError<
  OralDraftVerificationMismatch,
  { readonly brand: unique symbol }
>()(
  'OralDraftVerificationMismatch',
  errorFields('oral_draft_verification_mismatch'),
  UnprocessableEntityAnnotations(),
) {}
