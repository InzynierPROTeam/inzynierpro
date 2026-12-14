import type { UserId } from '@inzpro/domain/modules/identity/user'
import { receivedSubmission } from '@inzpro/domain/modules/submissions/submission'
import { DateTime, Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import type { NewAppReport } from '~api/modules/submissions/domain/app-report.model.js'

import { SubmissionIntake } from './submission-intake.service.js'
import { SubmissionsRepository } from './submissions.repository.js'

export const submitAppReport = Effect.fn('Submissions.submitAppReport')(function* (
  userId: UserId,
  report: NewAppReport,
) {
  const submissionsRepository = yield* SubmissionsRepository

  const transaction = yield* Transaction
  const intake = yield* SubmissionIntake

  return yield* transaction.run(
    Effect.gen(function* () {
      const added = yield* submissionsRepository.addAppReport(userId, report, {
        status: receivedSubmission,
        createdAt: yield* DateTime.now,
      })

      yield* intake.attach(userId, { type: 'app_report', report: added })

      return added
    }),
  )
})
