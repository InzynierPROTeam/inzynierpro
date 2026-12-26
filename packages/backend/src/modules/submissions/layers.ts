import { Layer } from 'effect'

import { SubmissionIntake } from './application/SubmissionIntake.js'
import { SubmissionOutcomes } from './application/SubmissionOutcomes.js'
import { SubmissionRedactions } from './application/SubmissionRedactions.js'
import { SubmissionsAccountData } from './application/SubmissionsAccountData.js'
import { SubmissionsForEditors } from './application/SubmissionsForEditors.js'
import * as SubmissionHandlers from './http/SubmissionHandlers.js'
import * as RedactionPurgeQueue from './infrastructure/jobs/RedactionPurgeQueue.js'
import * as SqlExamFeedbackReader from './infrastructure/persistence/SqlExamFeedbackReader.js'
import * as SqlExamFeedbackRepository from './infrastructure/persistence/SqlExamFeedbackRepository.js'
import * as SqlRedactionRepository from './infrastructure/persistence/SqlRedactionRepository.js'
import * as SqlSubmissionReader from './infrastructure/persistence/SqlSubmissionReader.js'
import * as SqlSubmissionRepository from './infrastructure/persistence/SqlSubmissionRepository.js'
import * as RedactionPurgeHandler from './jobs/RedactionPurgeHandler.js'

export const adapters = Layer.mergeAll(
  SqlExamFeedbackReader.layer,
  SqlExamFeedbackRepository.layer,
  SqlRedactionRepository.layer,
  SqlSubmissionReader.layer,
  SqlSubmissionRepository.layer,
)

export const services = Layer.mergeAll(
  SubmissionIntake.layer,
  SubmissionOutcomes.layer,
  SubmissionRedactions.layer,
  SubmissionsAccountData.layer,
  SubmissionsForEditors.layer,
)

export const queues = RedactionPurgeQueue.layer

export const handlers = SubmissionHandlers.layer

export const scheduleRedactionPurges = RedactionPurgeQueue.schedulePurges

export const consumeRedactionPurges = RedactionPurgeQueue.RedactionPurgeQueue.use(queue =>
  queue.process(RedactionPurgeHandler.handle),
)
