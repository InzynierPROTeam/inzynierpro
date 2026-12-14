import { Layer } from 'effect'

import { WrittenDailyPlanService } from './application/daily-plan.service.js'
import { WrittenStudyDataService } from './application/learner-data.service.js'
import { WrittenReviewService } from './application/review-state.service.js'
import * as StudyReaderPostgres from './infrastructure/study.reader.postgres.js'
import * as StudyRepositoryPostgres from './infrastructure/study.repository.postgres.js'

export const adapters = Layer.mergeAll(StudyReaderPostgres.layer, StudyRepositoryPostgres.layer)
export const services = Layer.mergeAll(WrittenDailyPlanService.layer, WrittenStudyDataService.layer)
export const workflows = WrittenReviewService.layer
