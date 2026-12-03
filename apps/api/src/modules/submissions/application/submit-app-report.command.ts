import type { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect } from 'effect'
import type { NewAppReport } from '~api/modules/submissions/domain/app-report.model.js'

import { SubmissionsRepository } from './submissions.repository.js'

export const submitAppReport = Effect.fn('Submissions.submitAppReport')(function* (
  userId: UserId,
  report: NewAppReport,
) {
  const submissionsRepository = yield* SubmissionsRepository

  return yield* submissionsRepository.addAppReport(userId, report, yield* DateTime.now)
})
