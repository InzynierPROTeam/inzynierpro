import { Schema } from 'effect'
import {
  ConflictAnnotations,
  contractError,
  NotFoundAnnotations,
} from '~api-contracts/utils/api-error.js'

export class QuestionNotFound extends Schema.TaggedError<
  QuestionNotFound,
  { readonly brand: unique symbol }
>()(
  'QuestionNotFound',
  contractError('question_not_found', 'The question was not found on this path.'),
  NotFoundAnnotations(),
) {}

export class StaleSessionPreview extends Schema.TaggedError<
  StaleSessionPreview,
  { readonly brand: unique symbol }
>()(
  'StaleSessionPreview',
  contractError(
    'stale_session_preview',
    'The available questions or settings changed. Review the preview before starting.',
  ),
  ConflictAnnotations(),
) {}

export class StudySessionNotFound extends Schema.TaggedError<
  StudySessionNotFound,
  { readonly brand: unique symbol }
>()(
  'StudySessionNotFound',
  contractError('study_session_not_found', 'The study session was not found.'),
  NotFoundAnnotations(),
) {}

export class SessionQuestionNotFound extends Schema.TaggedError<
  SessionQuestionNotFound,
  { readonly brand: unique symbol }
>()(
  'SessionQuestionNotFound',
  contractError('session_question_not_found', 'The study session question was not found.'),
  NotFoundAnnotations(),
) {}

export class StudySessionEnded extends Schema.TaggedError<
  StudySessionEnded,
  { readonly brand: unique symbol }
>()(
  'StudySessionEnded',
  contractError('study_session_ended', 'This study session has ended and accepts no more answers.'),
  ConflictAnnotations(),
) {}

export class SessionQuestionWithdrawn extends Schema.TaggedError<
  SessionQuestionWithdrawn,
  { readonly brand: unique symbol }
>()(
  'SessionQuestionWithdrawn',
  contractError(
    'session_question_withdrawn',
    'This question was withdrawn and accepts no more answers.',
  ),
  ConflictAnnotations(),
) {}
