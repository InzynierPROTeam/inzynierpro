import { Layer } from 'effect'

import { SubmissionsDataService } from './application/LearnerDataService.js'
import { RedactionService } from './application/RedactionService.js'
import { ReportedQuestionsService } from './application/ReportedQuestionsService.js'
import { ReportedRecalledSetsService } from './application/ReportedRecalledQuestionSetsService.js'
import { SubmissionReceiptService } from './application/SubmissionReceiptService.js'
import { SubmissionStatusService } from './application/SubmissionStatusService.js'
import * as RedactionRepositoryPostgres from './infrastructure/SqlRedactionRepository.js'
import * as SubmissionsReaderPostgres from './infrastructure/SqlSubmissionsReader.js'
import * as SubmissionsRepositoryPostgres from './infrastructure/SqlSubmissionsRepository.js'

export const adapters = Layer.mergeAll(
  RedactionRepositoryPostgres.layer,
  SubmissionsReaderPostgres.layer,
  SubmissionsRepositoryPostgres.layer,
)

export const services = Layer.mergeAll(
  RedactionService.layer,
  ReportedQuestionsService.layer,
  ReportedRecalledSetsService.layer,
  SubmissionReceiptService.layer,
  SubmissionsDataService.layer,
)

export const workflows = SubmissionStatusService.layer
