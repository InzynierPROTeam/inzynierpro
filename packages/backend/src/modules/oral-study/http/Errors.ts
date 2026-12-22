import {
  DistrictChamberNotChosen,
  InvalidOralQuizSelection,
  OralQuizCheckAlreadyAnswered,
  OralQuizCheckNotFound,
  OralQuizCheckWithdrawn,
  OralQuizFormatUnsupported,
  OralQuizUnavailable,
  InvalidOralSelfAssessment,
  OralCategoryNotFound,
  OralSelfAssessmentAlreadySubmitted,
  OralSessionAlreadyStarted,
} from '@inzpro/api-contracts/modules/oral-study/errors'
import { Effect } from 'effect'
import type { UnfinishedOralSessionExists } from '~backend/modules/oral-study/domain/Errors.js'

export const oralCategoryNotFound = Effect.fail(new OralCategoryNotFound())

export const districtChamberNotChosen = Effect.fail(new DistrictChamberNotChosen())

export const oralSessionAlreadyStarted = (error: UnfinishedOralSessionExists) =>
  Effect.fail(
    new OralSessionAlreadyStarted({
      sessionId: error.sessionId,
      currentPosition: error.currentPosition,
    }),
  )

export const invalidOralSelfAssessment = Effect.fail(new InvalidOralSelfAssessment())

export const oralSelfAssessmentAlreadySubmitted = Effect.fail(
  new OralSelfAssessmentAlreadySubmitted(),
)

export const oralQuizUnavailable = Effect.fail(new OralQuizUnavailable())

export const oralQuizFormatUnsupported = Effect.fail(new OralQuizFormatUnsupported())

export const oralQuizCheckNotFound = Effect.fail(new OralQuizCheckNotFound())

export const invalidOralQuizSelection = Effect.fail(new InvalidOralQuizSelection())

export const oralQuizCheckWithdrawn = Effect.fail(new OralQuizCheckWithdrawn())

export const oralQuizCheckAlreadyAnswered = Effect.fail(new OralQuizCheckAlreadyAnswered())
