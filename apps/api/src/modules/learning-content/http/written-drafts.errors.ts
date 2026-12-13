import {
  QuestionDocumentNotFound,
  QuestionImageUnknown,
  QuestionPathUnavailable,
  WrittenDraftConflict,
  WrittenQuestionNotFound,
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

export const failWrittenDraftWrite = logAndFailInternalServerError(
  'Could not store the question draft.',
)
