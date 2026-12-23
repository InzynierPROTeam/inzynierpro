import { Layer } from 'effect'

import { WrittenDailyPlanService } from './application/DailyPlanService.js'
import { WrittenStudyDataService } from './application/LearnerDataService.js'
import { WrittenQuestionAnnotations } from './application/QuestionAnnotationsService.js'
import { WrittenReviewService } from './application/ReviewStateService.js'
import * as StudyReaderPostgres from './infrastructure/SqlStudyReader.js'
import * as StudyRepositoryPostgres from './infrastructure/SqlStudyRepository.js'

export const adapters = Layer.mergeAll(StudyReaderPostgres.layer, StudyRepositoryPostgres.layer)

export const services = Layer.mergeAll(
  WrittenDailyPlanService.layer,
  WrittenQuestionAnnotations.layer,
  WrittenStudyDataService.layer,
)

export const workflows = WrittenReviewService.layer
