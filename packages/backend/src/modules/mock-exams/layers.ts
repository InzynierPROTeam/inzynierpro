import { Layer } from 'effect'

import { ExamBlueprintPublication } from './application/ExamBlueprintPublication.js'
import { MockExamAccountData } from './application/MockExamAccountData.js'
import * as AdminExamBlueprintsHandlers from './http/AdminExamBlueprintsHandlers.js'
import * as MockExamHandlers from './http/MockExamHandlers.js'
import * as AttemptDeadlineQueue from './infrastructure/jobs/AttemptDeadlineQueue.js'
import * as SqlExamBlueprintReader from './infrastructure/persistence/SqlExamBlueprintReader.js'
import * as SqlExamBlueprintRepository from './infrastructure/persistence/SqlExamBlueprintRepository.js'
import * as SqlExamStatisticsRepository from './infrastructure/persistence/SqlExamStatisticsRepository.js'
import * as SqlMockExamAttemptReader from './infrastructure/persistence/SqlMockExamAttemptReader.js'
import * as SqlMockExamAttemptRepository from './infrastructure/persistence/SqlMockExamAttemptRepository.js'
import * as AttemptDeadlineHandler from './jobs/AttemptDeadlineHandler.js'

export const adapters = Layer.mergeAll(
  SqlExamBlueprintReader.layer,
  SqlExamBlueprintRepository.layer,
  SqlExamStatisticsRepository.layer,
  SqlMockExamAttemptReader.layer,
  SqlMockExamAttemptRepository.layer,
)

export const services = Layer.mergeAll(ExamBlueprintPublication.layer, MockExamAccountData.layer)

export const queues = AttemptDeadlineQueue.layer

export const handlers = Layer.mergeAll(AdminExamBlueprintsHandlers.layer, MockExamHandlers.layer)

export const consumeAttemptDeadlines = AttemptDeadlineQueue.AttemptDeadlineQueue.use(queue =>
  queue.process(AttemptDeadlineHandler.handle),
)
