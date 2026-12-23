import {
  SessionQuestionPosition,
  StudySessionId,
} from '@inzpro/domain/modules/learning/study-session'
import { Schema } from 'effect'

export class StudyDocumentNotFound extends Schema.TaggedError<
  StudyDocumentNotFound,
  { readonly brand: unique symbol }
>()('StudyDocumentNotFound', {}) {}

export class UnfinishedSessionExists extends Schema.TaggedError<
  UnfinishedSessionExists,
  { readonly brand: unique symbol }
>()('UnfinishedSessionExists', {
  sessionId: StudySessionId,
  currentPosition: SessionQuestionPosition,
}) {}
