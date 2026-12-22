import { Layer } from 'effect'

import { OralStudyDataService } from './application/LearnerDataService.js'
import { OralDailyPlanService } from './application/OralDailyPlanService.js'
import { OralReviewService } from './application/OralReviewStateService.js'
import * as OralSessionQuizReaderPostgres from './infrastructure/SqlOralSessionQuizReader.js'
import * as OralSessionQuizRepositoryPostgres from './infrastructure/SqlOralSessionQuizRepository.js'
import * as OralStudyReaderPostgres from './infrastructure/SqlOralStudyReader.js'
import * as OralStudyRepositoryPostgres from './infrastructure/SqlOralStudyRepository.js'

export const adapters = Layer.mergeAll(
  OralSessionQuizReaderPostgres.layer,
  OralSessionQuizRepositoryPostgres.layer,
  OralStudyReaderPostgres.layer,
  OralStudyRepositoryPostgres.layer,
)

export const services = Layer.mergeAll(OralDailyPlanService.layer, OralStudyDataService.layer)
export const workflows = OralReviewService.layer
