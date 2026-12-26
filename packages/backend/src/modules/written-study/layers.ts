import { Layer } from 'effect'

import { WrittenQuestionAnnotations } from './application/personal/WrittenQuestionAnnotations.js'
import { WrittenEvidence } from './application/WrittenEvidence.js'
import { WrittenStudyAccountData } from './application/WrittenStudyAccountData.js'
import * as WrittenStudyHandlers from './http/WrittenStudyHandlers.js'
import * as SqlAnswerStatisticsRepository from './infrastructure/persistence/SqlAnswerStatisticsRepository.js'
import * as SqlPersonalQuestionReader from './infrastructure/persistence/SqlPersonalQuestionReader.js'
import * as SqlPersonalQuestionRepository from './infrastructure/persistence/SqlPersonalQuestionRepository.js'
import * as SqlQuestionDetailsReader from './infrastructure/persistence/SqlQuestionDetailsReader.js'
import * as SqlReviewHistoryRepository from './infrastructure/persistence/SqlReviewHistoryRepository.js'
import * as SqlReviewQueueReader from './infrastructure/persistence/SqlReviewQueueReader.js'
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
  SqlStudyMaterialReader.layer,
  SqlStudyProgressRepository.layer,
  SqlStudySessionReader.layer,
  SqlStudySessionRepository.layer,
)

export const services = Layer.mergeAll(
  WrittenStudyAccountData.layer,
  WrittenEvidence.layer,
  WrittenQuestionAnnotations.layer,
)

export const handlers = WrittenStudyHandlers.layer
