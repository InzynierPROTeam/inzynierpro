import { Schema } from 'effect'
import {
  ConflictAnnotations,
  NotFoundAnnotations,
  UnprocessableEntityAnnotations,
  errorFields,
} from '~api-contracts/utils/api-error.js'

export class WrittenQuestionNotFound extends Schema.TaggedError<
  WrittenQuestionNotFound,
  { readonly brand: unique symbol }
>()('WrittenQuestionNotFound', errorFields('written_question_not_found'), NotFoundAnnotations()) {}

export class QuestionDocumentNotFound extends Schema.TaggedError<
  QuestionDocumentNotFound,
  { readonly brand: unique symbol }
>()(
  'QuestionDocumentNotFound',
  errorFields('question_document_not_found'),
  NotFoundAnnotations(),
) {}

export class WrittenDraftConflict extends Schema.TaggedError<
  WrittenDraftConflict,
  { readonly brand: unique symbol }
>()('WrittenDraftConflict', errorFields('written_draft_conflict'), ConflictAnnotations()) {}

export class WrittenDraftVerificationMismatch extends Schema.TaggedError<
  WrittenDraftVerificationMismatch,
  { readonly brand: unique symbol }
>()(
  'WrittenDraftVerificationMismatch',
  errorFields('written_draft_verification_mismatch'),
  UnprocessableEntityAnnotations(),
) {}

export class WrittenDraftNotVerified extends Schema.TaggedError<
  WrittenDraftNotVerified,
  { readonly brand: unique symbol }
>()('WrittenDraftNotVerified', errorFields('written_draft_not_verified'), ConflictAnnotations()) {}

export class WrittenRevisionNotWithdrawable extends Schema.TaggedError<
  WrittenRevisionNotWithdrawable,
  { readonly brand: unique symbol }
>()(
  'WrittenRevisionNotWithdrawable',
  errorFields('written_revision_not_withdrawable'),
  ConflictAnnotations(),
) {}
