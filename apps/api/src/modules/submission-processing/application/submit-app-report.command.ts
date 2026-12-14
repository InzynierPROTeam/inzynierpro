import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { SubmissionReceiptService } from '~api/modules/submissions/application/submission-receipt.service.js'
import type { NewAppReport } from '~api/modules/submissions/domain/app-report.model.js'
import { WorkItemIntakeService } from '~api/modules/work-items/application/intake.service.js'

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
