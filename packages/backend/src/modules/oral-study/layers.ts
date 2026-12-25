import { Layer } from 'effect'

import { OralStudyAccountData } from './application/OralStudyAccountData.js'
import * as OralStudyHandlers from './http/OralStudyHandlers.js'
import * as SqlAnswerStatisticsRepository from './infrastructure/persistence/SqlAnswerStatisticsRepository.js'
import * as SqlPersonalQuestionReader from './infrastructure/persistence/SqlPersonalQuestionReader.js'
import * as SqlPersonalQuestionRepository from './infrastructure/persistence/SqlPersonalQuestionRepository.js'
import * as SqlQuestionDetailsReader from './infrastructure/persistence/SqlQuestionDetailsReader.js'
import * as SqlReviewHistoryRepository from './infrastructure/persistence/SqlReviewHistoryRepository.js'
import * as SqlReviewQueueReader from './infrastructure/persistence/SqlReviewQueueReader.js'
import * as SqlSessionQuizReader from './infrastructure/persistence/SqlSessionQuizReader.js'
import * as SqlSessionQuizRepository from './infrastructure/persistence/SqlSessionQuizRepository.js'
import * as SqlStudyMaterialReader from './infrastructure/persistence/SqlStudyMaterialReader.js'
import * as SqlStudyProgressRepository from './infrastructure/persistence/SqlStudyProgressRepository.js'
import * as SqlStudySessionReader from './infrastructure/persistence/SqlStudySessionReader.js'
import * as SqlStudySessionRepository from './infrastructure/persistence/SqlStudySessionRepository.js'

export const adapters = Layer.mergeAll(
  SqlAnswerStatisticsRepository.layer,
  SqlPersonalQuestionReader.layer,
  SqlPersonalQuestionRepository.layer,
  SqlQuestionDetailsReader.layer,
  SqlReviewHistoryRepository.layer,
  SqlReviewQueueReader.layer,
  SqlSessionQuizReader.layer,
  SqlSessionQuizRepository.layer,
  SqlStudyMaterialReader.layer,
  SqlStudyProgressRepository.layer,
  SqlStudySessionReader.layer,
  SqlStudySessionRepository.layer,
)

export const services = OralStudyAccountData.layer

export const handlers = OralStudyHandlers.layer
