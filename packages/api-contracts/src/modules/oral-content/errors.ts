import { Schema } from 'effect'
import {
  BadRequestAnnotations,
  ConflictAnnotations,
  NotFoundAnnotations,
  UnprocessableEntityAnnotations,
  contractError,
} from '~api-contracts/utils/api-error.js'

export class OralQuestionNotFound extends Schema.TaggedError<
  OralQuestionNotFound,
  { readonly brand: unique symbol }
>()(
  'OralQuestionNotFound',
  contractError('oral_question_not_found', 'This oral question does not exist.'),
  NotFoundAnnotations(),
) {}

export class OralCategoryNotFound extends Schema.TaggedError<
  OralCategoryNotFound,
  { readonly brand: unique symbol }
>()(
  'OralCategoryNotFound',
  contractError('oral_category_not_found', 'The selected oral category does not exist.'),
  NotFoundAnnotations(),
) {}

export class OralDraftConflict extends Schema.TaggedError<
  OralDraftConflict,
  { readonly brand: unique symbol }
>()(
  'OralDraftConflict',
  contractError('oral_draft_conflict', 'This draft was changed or removed in the meantime.'),
  ConflictAnnotations(),
) {}

export class OralDraftNotVerified extends Schema.TaggedError<
  OralDraftNotVerified,
  { readonly brand: unique symbol }
>()(
  'OralDraftNotVerified',
  contractError('oral_draft_not_verified', 'Verify this draft before publishing it.'),
  ConflictAnnotations(),
) {}

export class OralRevisionNotWithdrawable extends Schema.TaggedError<
  OralRevisionNotWithdrawable,
  { readonly brand: unique symbol }
>()(
  'OralRevisionNotWithdrawable',
  contractError(
    'oral_revision_not_withdrawable',
    'Only a published revision that is still available can be withdrawn.',
  ),
  ConflictAnnotations(),
) {}

export class OralStructureInvalid extends Schema.TaggedError<
  OralStructureInvalid,
  { readonly brand: unique symbol }
>()(
  'OralStructureInvalid',
  contractError(
    'oral_structure_invalid',
    'The selected order, chamber or source is invalid, or the link already exists.',
  ),
  BadRequestAnnotations(),
) {}

export class OralDraftContentInvalid extends Schema.TaggedError<
  OralDraftContentInvalid,
  { readonly brand: unique symbol }
>()(
  'OralDraftContentInvalid',
  contractError(
    'oral_draft_content_invalid',
    'The question and answer must contain valid rich content.',
  ),
  UnprocessableEntityAnnotations(),
) {}

export class OralDraftNeedsReview extends Schema.TaggedError<
  OralDraftNeedsReview,
  { readonly brand: unique symbol }
>()(
  'OralDraftNeedsReview',
  contractError(
    'oral_draft_needs_review',
    'This draft is held for review. Resolve the reason and release it before verifying.',
  ),
  ConflictAnnotations(),
) {}

export class OralDraftVerificationMismatch extends Schema.TaggedError<
  OralDraftVerificationMismatch,
  { readonly brand: unique symbol }
>()(
  'OralDraftVerificationMismatch',
  contractError(
    'oral_draft_verification_mismatch',
    'Check the classification, content and every essential reference, or use expert judgement when there is none.',
  ),
  UnprocessableEntityAnnotations(),
) {}
