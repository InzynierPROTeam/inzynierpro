import { Layer } from 'effect'

import { OralStudyDataService } from './application/learner-data.service.js'
import { OralDailyPlanService } from './application/oral-daily-plan.service.js'
import { OralReviewService } from './application/oral-review-state.service.js'
import * as OralSessionQuizReaderPostgres from './infrastructure/oral-session-quiz.reader.postgres.js'
import * as OralSessionQuizRepositoryPostgres from './infrastructure/oral-session-quiz.repository.postgres.js'
import * as OralStudyReaderPostgres from './infrastructure/oral-study.reader.postgres.js'
import * as OralStudyRepositoryPostgres from './infrastructure/oral-study.repository.postgres.js'

export const adapters = Layer.mergeAll(
  OralSessionQuizReaderPostgres.layer,
  OralSessionQuizRepositoryPostgres.layer,
  OralStudyReaderPostgres.layer,
  OralStudyRepositoryPostgres.layer,
)

export const services = Layer.mergeAll(OralDailyPlanService.layer, OralStudyDataService.layer)
export const workflows = OralReviewService.layer
