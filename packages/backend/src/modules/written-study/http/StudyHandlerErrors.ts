import { QuestionNotFound } from '@inzpro/api-contracts/modules/learning/errors'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import {
  DocumentNotFound,
  StudySessionAlreadyStarted,
} from '@inzpro/api-contracts/modules/written-study/errors'
import { Effect } from 'effect'

import type { UnfinishedSessionExists } from '../application/WrittenStudyErrors.js'

export const pathAccessDenied = Effect.fail(new PathAccessDenied())

export const documentNotFound = Effect.fail(new DocumentNotFound())

export const questionNotFound = Effect.fail(new QuestionNotFound())

export const studySessionAlreadyStarted = ({
  sessionId,
  currentPosition,
}: UnfinishedSessionExists) =>
  Effect.fail(new StudySessionAlreadyStarted({ sessionId, currentPosition }))
