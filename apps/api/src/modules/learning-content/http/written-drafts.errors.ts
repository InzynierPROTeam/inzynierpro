import {
  ChangeKindMismatch,
  QuestionDocumentNotFound,
  QuestionImageUnknown,
  QuestionPathUnavailable,
  QuestionReferenceDocumentUnknown,
  QuestionReferenceUnavailable,
  QuestionReferenceUnlocated,
  WrittenDraftConflict,
  WrittenDraftNotVerified,
  WrittenDraftVerificationMismatch,
  WrittenQuestionNotFound,
  WrittenRevisionNotWithdrawable,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import { Effect } from 'effect'
import { logAndFailInternalServerError } from '~api/lib/internal-server-error.js'

export const writtenQuestionNotFound = Effect.fail(
  new WrittenQuestionNotFound({
    type: 'written_question_not_found',
    message: 'This written question does not exist.',
  }),
)

export const questionDocumentNotFound = Effect.fail(
  new QuestionDocumentNotFound({
    type: 'question_document_not_found',
    message: 'The selected document does not exist.',
  }),
)

export const questionPathUnavailable = Effect.fail(
  new QuestionPathUnavailable({
    type: 'question_path_unavailable',
    message: 'A selected path does not include the document of this question.',
  }),
)

export const questionImageUnknown = Effect.fail(
  new QuestionImageUnknown({
    type: 'question_image_unknown',
    message: 'The explanation uses an image that was not uploaded.',
  }),
)

export const writtenDraftConflict = Effect.fail(
  new WrittenDraftConflict({
    type: 'written_draft_conflict',
    message: 'This draft was changed or removed in the meantime.',
  }),
)

export const questionReferenceDocumentUnknown = Effect.fail(
  new QuestionReferenceDocumentUnknown({
    type: 'question_reference_document_unknown',
    message: 'A reference cites a document that does not exist.',
  }),
)

export const questionReferenceUnavailable = Effect.fail(
  new QuestionReferenceUnavailable({
    type: 'question_reference_unavailable',
    message: 'The checked edition does not contain the cited unit or page.',
  }),
)

export const questionReferenceUnlocated = Effect.fail(
  new QuestionReferenceUnlocated({
    type: 'question_reference_unlocated',
    message: 'An essential reference must name a unit or page of this edition.',
  }),
)

export const writtenDraftVerificationMismatch = Effect.fail(
  new WrittenDraftVerificationMismatch({
    type: 'written_draft_verification_mismatch',
    message: 'Check every essential reference, or use expert judgement when there is none.',
  }),
)

export const writtenDraftNotVerified = Effect.fail(
  new WrittenDraftNotVerified({
    type: 'written_draft_not_verified',
    message: 'Verify this draft before publishing it.',
  }),
)

export const changeKindMismatch = Effect.fail(
  new ChangeKindMismatch({
    type: 'change_kind_mismatch',
    message: 'Choose a change kind for a published question and none for its first publication.',
  }),
)

export const writtenRevisionNotWithdrawable = Effect.fail(
  new WrittenRevisionNotWithdrawable({
    type: 'written_revision_not_withdrawable',
    message: 'Only the published revision in use can be withdrawn.',
  }),
)

export const failWrittenDraftWrite = logAndFailInternalServerError(
  'Could not store the question draft.',
)
