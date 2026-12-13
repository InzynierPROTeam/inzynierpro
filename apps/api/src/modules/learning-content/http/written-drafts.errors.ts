import { QuestionPathUnavailable } from '@inzpro/api-contracts/modules/learning-content/errors'
import {
  QuestionDocumentNotFound,
  WrittenDraftConflict,
  WrittenDraftNotVerified,
  WrittenDraftVerificationMismatch,
  WrittenQuestionNotFound,
  WrittenRevisionNotWithdrawable,
} from '@inzpro/api-contracts/modules/written-content/errors'
import { Effect } from 'effect'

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

export const writtenDraftConflict = Effect.fail(
  new WrittenDraftConflict({
    type: 'written_draft_conflict',
    message: 'This draft was changed or removed in the meantime.',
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

export const writtenRevisionNotWithdrawable = Effect.fail(
  new WrittenRevisionNotWithdrawable({
    type: 'written_revision_not_withdrawable',
    message: 'Only the published revision in use can be withdrawn.',
  }),
)
