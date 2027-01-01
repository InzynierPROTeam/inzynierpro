import { Schema } from 'effect'
import {
  ConflictAnnotations,
  NotFoundAnnotations,
  UnprocessableEntityAnnotations,
  contractError,
} from '~api-contracts/utils/api-error.js'

export class WrittenQuestionNotFound extends Schema.TaggedError<
  WrittenQuestionNotFound,
  { readonly brand: unique symbol }
>()(
  'WrittenQuestionNotFound',
  contractError('written_question_not_found', 'This written question does not exist.'),
  NotFoundAnnotations(),
) {}

export class QuestionDocumentNotFound extends Schema.TaggedError<
  QuestionDocumentNotFound,
  { readonly brand: unique symbol }
>()(
  'QuestionDocumentNotFound',
  contractError('question_document_not_found', 'The selected document does not exist.'),
  NotFoundAnnotations(),
) {}

export class WrittenDraftConflict extends Schema.TaggedError<
  WrittenDraftConflict,
  { readonly brand: unique symbol }
>()(
  'WrittenDraftConflict',
  contractError('written_draft_conflict', 'This draft was changed or removed in the meantime.'),
  ConflictAnnotations(),
) {}

export class WrittenDraftNeedsReview extends Schema.TaggedError<
  WrittenDraftNeedsReview,
  { readonly brand: unique symbol }
>()(
  'WrittenDraftNeedsReview',
  contractError(
    'written_draft_needs_review',
    'This draft is held for review. Resolve the reason and release it before verifying.',
  ),
  ConflictAnnotations(),
) {}

export class WrittenDraftVerificationMismatch extends Schema.TaggedError<
  WrittenDraftVerificationMismatch,
  { readonly brand: unique symbol }
>()(
  'WrittenDraftVerificationMismatch',
  contractError(
    'written_draft_verification_mismatch',
    'Check the classification, content and every essential reference, or use expert judgement when there is none.',
  ),
  UnprocessableEntityAnnotations(),
) {}

export class WrittenDraftContentInvalid extends Schema.TaggedError<
  WrittenDraftContentInvalid,
  { readonly brand: unique symbol }
>()(
  'WrittenDraftContentInvalid',
  contractError(
    'written_draft_content_invalid',
    'Add an explanation of the correct answer before publishing.',
  ),
  UnprocessableEntityAnnotations(),
) {}

export class WrittenDraftNotVerified extends Schema.TaggedError<
  WrittenDraftNotVerified,
  { readonly brand: unique symbol }
>()(
  'WrittenDraftNotVerified',
  contractError('written_draft_not_verified', 'Verify this draft before publishing it.'),
  ConflictAnnotations(),
) {}

export class WrittenRevisionNotWithdrawable extends Schema.TaggedError<
  WrittenRevisionNotWithdrawable,
  { readonly brand: unique symbol }
>()(
  'WrittenRevisionNotWithdrawable',
  contractError(
    'written_revision_not_withdrawable',
    'Only a published revision that is still available can be withdrawn.',
  ),
  ConflictAnnotations(),
) {}
