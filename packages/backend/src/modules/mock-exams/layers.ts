import { Layer } from 'effect'

import { AttemptDeadlineQueue } from './application/attempt-deadline.queue.js'
import { AttemptEndingService } from './application/attempt-ending.service.js'
import { CurrentAttemptService } from './application/current-attempt.service.js'
import { MockExamDataService } from './application/learner-data.service.js'
import * as MockExamReaderPostgres from './infrastructure/mock-exam.reader.postgres.js'
import * as MockExamRepositoryPostgres from './infrastructure/mock-exam.repository.postgres.js'

export const adapters = Layer.mergeAll(
  MockExamReaderPostgres.layer,
  MockExamRepositoryPostgres.layer,
)

export const services = Layer.mergeAll(CurrentAttemptService.layer, MockExamDataService.layer)
export const queues = AttemptDeadlineQueue.layer
export const attemptEnding = AttemptEndingService.layer
