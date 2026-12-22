import {
  QuestionNotFound,
  SessionQuestionNotFound,
  SessionQuestionWithdrawn,
  StaleSessionPreview,
  StudySessionEnded,
  StudySessionNotFound,
} from '@inzpro/api-contracts/modules/learning/errors'
import { Effect } from 'effect'

export const questionNotFound = Effect.fail(new QuestionNotFound())

export const staleSessionPreview = Effect.fail(new StaleSessionPreview())

export const studySessionNotFound = Effect.fail(new StudySessionNotFound())

export const sessionQuestionNotFound = Effect.fail(new SessionQuestionNotFound())

export const studySessionEnded = Effect.fail(new StudySessionEnded())

export const sessionQuestionWithdrawn = Effect.fail(new SessionQuestionWithdrawn())
