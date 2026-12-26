import { Layer } from 'effect'

import { OralStudyAccountData } from './application/OralStudyAccountData.js'
import * as OralStudyHandlers from './http/OralStudyHandlers.js'
import * as SqlQuestionDetailsReader from './infrastructure/persistence/material/SqlQuestionDetailsReader.js'
import * as SqlStudyMaterialReader from './infrastructure/persistence/material/SqlStudyMaterialReader.js'
import * as SqlPersonalQuestionReader from './infrastructure/persistence/personal/SqlPersonalQuestionReader.js'
import * as SqlPersonalQuestionRepository from './infrastructure/persistence/personal/SqlPersonalQuestionRepository.js'
import * as SqlSessionQuizReader from './infrastructure/persistence/quiz/SqlSessionQuizReader.js'
import * as SqlSessionQuizRepository from './infrastructure/persistence/quiz/SqlSessionQuizRepository.js'
import * as SqlReviewHistoryRepository from './infrastructure/persistence/review/SqlReviewHistoryRepository.js'
import * as SqlReviewQueueReader from './infrastructure/persistence/review/SqlReviewQueueReader.js'
import * as SqlStudyProgressRepository from './infrastructure/persistence/session/SqlStudyProgressRepository.js'
import * as SqlStudySessionReader from './infrastructure/persistence/session/SqlStudySessionReader.js'
import * as SqlStudySessionRepository from './infrastructure/persistence/session/SqlStudySessionRepository.js'
import * as SqlAnswerStatisticsRepository from './infrastructure/persistence/SqlAnswerStatisticsRepository.js'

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
