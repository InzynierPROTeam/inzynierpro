import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { WorkIntake } from '~backend/modules/editorial-work/public.js'
import { type NewAppReport, SubmissionIntake } from '~backend/modules/submissions/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

type Input = {
  readonly userId: UserId
  readonly report: NewAppReport
}

export const execute = Effect.fn('SubmitAppReportCommand.execute')(function* ({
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
}, InfrastructureError.wrap('SubmitAppReportCommand'))
