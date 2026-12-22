import { Layer } from 'effect'

import { AttemptDeadlineQueue } from './application/AttemptDeadlineQueue.js'
import { AttemptEndingService } from './application/AttemptEndingService.js'
import { CurrentAttemptService } from './application/CurrentAttemptService.js'
import { MockExamDataService } from './application/LearnerDataService.js'
import * as MockExamReaderPostgres from './infrastructure/SqlMockExamReader.js'
import * as MockExamRepositoryPostgres from './infrastructure/SqlMockExamRepository.js'

export const adapters = Layer.mergeAll(
  MockExamReaderPostgres.layer,
  MockExamRepositoryPostgres.layer,
)

export const services = Layer.mergeAll(CurrentAttemptService.layer, MockExamDataService.layer)
export const queues = AttemptDeadlineQueue.layer
export const attemptEnding = AttemptEndingService.layer
