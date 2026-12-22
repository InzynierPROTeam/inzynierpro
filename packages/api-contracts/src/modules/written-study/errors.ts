import {
  SessionQuestionPosition,
  StudySessionId,
} from '@inzpro/domain/modules/learning/study-session'
import { Schema } from 'effect'
import {
  ConflictAnnotations,
  contractError,
  NotFoundAnnotations,
  UnprocessableEntityAnnotations,
} from '~api-contracts/utils/api-error.js'

export class DocumentNotFound extends Schema.TaggedError<
  DocumentNotFound,
  { readonly brand: unique symbol }
>()(
  'DocumentNotFound',
  contractError('document_not_found', 'The selected material was not found.'),
  NotFoundAnnotations(),
) {}

export class StudySessionAlreadyStarted extends Schema.TaggedError<
  StudySessionAlreadyStarted,
  { readonly brand: unique symbol }
>()(
  'StudySessionAlreadyStarted',
  {
    ...contractError(
      'study_session_already_started',
      'This material already has an unfinished study session. Continue it instead.',
    ),
    sessionId: StudySessionId,
    currentPosition: SessionQuestionPosition,
  },
  ConflictAnnotations(),
) {}

export class InvalidSessionAnswer extends Schema.TaggedError<
  InvalidSessionAnswer,
  { readonly brand: unique symbol }
>()(
  'InvalidSessionAnswer',
  contractError('invalid_session_answer', 'The answer does not belong to this session question.'),
  UnprocessableEntityAnnotations(),
) {}

export class SessionAnswerAlreadySubmitted extends Schema.TaggedError<
  SessionAnswerAlreadySubmitted,
  { readonly brand: unique symbol }
>()(
  'SessionAnswerAlreadySubmitted',
  contractError(
    'session_answer_already_submitted',
    'This question already has a submitted answer in this session.',
  ),
  ConflictAnnotations(),
) {}
