import {
  ChangeKindMismatch,
  QuestionImageUnknown,
  QuestionReferenceDocumentUnknown,
  QuestionReferenceUnavailable,
  QuestionReferenceUnlocated,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import { Effect } from 'effect'
import { logAndFailInternalServerError } from '~backend/runtime/http/InternalServerError.js'

export const questionImageUnknown = Effect.fail(
  new QuestionImageUnknown({
    type: 'question_image_unknown',
    message: 'The draft uses an image that was not uploaded.',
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

export const changeKindMismatch = Effect.fail(
  new ChangeKindMismatch({
    type: 'change_kind_mismatch',
    message: 'Choose a change kind for a published question and none for its first publication.',
  }),
)

export const failQuestionDraftWrite = logAndFailInternalServerError(
  'Could not store the question draft.',
)
