import { Layer } from 'effect'

import { SubmissionsDataService } from './application/learner-data.service.js'
import { RedactionService } from './application/redaction.service.js'
import { ReportedQuestionsService } from './application/reported-questions.service.js'
import { ReportedRecalledSetsService } from './application/reported-recalled-question-sets.service.js'
import { SubmissionReceiptService } from './application/submission-receipt.service.js'
import { SubmissionStatusService } from './application/submission-status.service.js'
import * as RedactionRepositoryPostgres from './infrastructure/redaction.repository.postgres.js'
import * as SubmissionsReaderPostgres from './infrastructure/submissions.reader.postgres.js'
import * as SubmissionsRepositoryPostgres from './infrastructure/submissions.repository.postgres.js'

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
