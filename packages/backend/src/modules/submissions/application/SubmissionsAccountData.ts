import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { AuthoredSubmission } from '../domain/Submission.js'
import { ExamFeedbackRepository } from './ports/ExamFeedbackRepository.js'
import { RedactionRepository } from './ports/RedactionRepository.js'
import { SubmissionReader } from './ports/SubmissionReader.js'
import { SubmissionRepository } from './ports/SubmissionRepository.js'

export class SubmissionsAccountData extends Context.Service<
  SubmissionsAccountData,
  {
    readonly forgetAccount: (
      userId: UserId,
    ) => Effect.Effect<ReadonlyArray<AuthoredSubmission>, InfrastructureError>
  }
>()('backend/submissions/SubmissionsAccountData') {
  static readonly layer = Layer.effect(
    SubmissionsAccountData,
    Effect.gen(function* () {
      const examFeedbackRepository = yield* ExamFeedbackRepository
      const redactionRepository = yield* RedactionRepository
      const submissionReader = yield* SubmissionReader
      const submissionRepository = yield* SubmissionRepository

      return SubmissionsAccountData.of({
        forgetAccount: Effect.fn('Submissions.SubmissionsAccountData.forgetAccount')(
          function* (userId) {
            yield* examFeedbackRepository.forget(userId)
            yield* submissionRepository.lockByAuthor(userId)
            const written = yield* submissionReader.findWithFreeText(userId)
            yield* redactionRepository.purgeByAuthor(userId)
            yield* submissionRepository.anonymizeAuthor(userId)

            return written
          },
        ),
      })
    }),
  )
}
