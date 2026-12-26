import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { WorkIntake } from '~backend/modules/editorial-work/public.js'
import { type NewAppReport, SubmissionIntake } from '~backend/modules/submissions/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

type Input = {
  readonly userId: UserId
  readonly report: NewAppReport
}

export const execute = Effect.fn('SubmissionProcessing.SubmitAppReportCommand.execute')(function* ({
  userId,
  report,
}: Input) {
  const transaction = yield* Transaction
  const submissionIntake = yield* SubmissionIntake
  const workIntake = yield* WorkIntake

  return yield* transaction.run(
    Effect.gen(function* () {
      const received = yield* submissionIntake.receiveAppReport(userId, report)

      if (received.isNew) {
        yield* workIntake.openAppIssue(userId, received.report.id, report.category)
      }

      return received.report
    }),
  )
})
