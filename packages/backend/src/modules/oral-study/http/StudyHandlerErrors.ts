import {
  QuestionNotFound,
  StaleSessionPreview,
  StudySessionNotFound,
} from '@inzpro/api-contracts/modules/learning/errors'
import {
  DistrictChamberNotChosen,
  OralCategoryNotFound,
  OralSessionAlreadyStarted,
} from '@inzpro/api-contracts/modules/oral-study/errors'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import { Effect } from 'effect'

import type { UnfinishedSessionExists } from '../application/OralStudyErrors.js'

export const pathAccessDenied = Effect.fail(new PathAccessDenied())

export const categoryNotFound = Effect.fail(new OralCategoryNotFound())

export const districtChamberNotChosen = Effect.fail(new DistrictChamberNotChosen())

export const staleSessionPreview = Effect.fail(new StaleSessionPreview())

export const studySessionNotFound = Effect.fail(new StudySessionNotFound())

export const questionNotFound = Effect.fail(new QuestionNotFound())

export const studySessionAlreadyStarted = ({
  sessionId,
  currentPosition,
}: UnfinishedSessionExists) =>
  Effect.fail(new OralSessionAlreadyStarted({ sessionId, currentPosition }))
