import {
  DocumentNotFound,
  InvalidSessionAnswer,
  SessionAnswerAlreadySubmitted,
  StudySessionAlreadyStarted,
} from '@inzpro/api-contracts/modules/written-study/errors'
import { Effect } from 'effect'
import type { UnfinishedSessionExists } from '~backend/modules/written-study/domain/Errors.js'

export const documentNotFound = Effect.fail(new DocumentNotFound())

export const studySessionAlreadyStarted = (error: UnfinishedSessionExists) =>
  Effect.fail(
    new StudySessionAlreadyStarted({
      sessionId: error.sessionId,
      currentPosition: error.currentPosition,
    }),
  )

export const invalidSessionAnswer = Effect.fail(new InvalidSessionAnswer())

export const sessionAnswerAlreadySubmitted = Effect.fail(new SessionAnswerAlreadySubmitted())
