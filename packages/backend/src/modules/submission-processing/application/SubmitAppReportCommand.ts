import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { SubmissionReceiptService } from '~backend/modules/submissions/application/SubmissionReceiptService.js'
import type { NewAppReport } from '~backend/modules/submissions/domain/AppReportModel.js'
import { WorkItemIntakeService } from '~backend/modules/work-items/application/IntakeService.js'

export const submitAppReport = Effect.fn('SubmissionProcessing.submitAppReport')(function* (
  userId: UserId,
  report: NewAppReport,
) {
  const submissionReceiptService = yield* SubmissionReceiptService
  const transaction = yield* Transaction
  const workItemIntakeService = yield* WorkItemIntakeService

  return yield* transaction.run(
    Effect.gen(function* () {
      const added = yield* submissionReceiptService.receiveAppReport(userId, report)

      yield* workItemIntakeService.attach(userId, { type: 'app_report', report: added })

      return added
    }),
  )
})
