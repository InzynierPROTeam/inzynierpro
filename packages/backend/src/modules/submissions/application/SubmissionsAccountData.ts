import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ExamFeedbackRepository } from './ports/ExamFeedbackRepository.js'
import { SubmissionRepository } from './ports/SubmissionRepository.js'

export class SubmissionsAccountData extends Context.Service<
  SubmissionsAccountData,
  { readonly forgetAccount: (userId: UserId) => Effect.Effect<void, InfrastructureError> }
>()('backend/submissions/SubmissionsAccountData') {
  static readonly layer = Layer.effect(
    SubmissionsAccountData,
    Effect.gen(function* () {
      const examFeedbackRepository = yield* ExamFeedbackRepository
      const submissionRepository = yield* SubmissionRepository

      return SubmissionsAccountData.of({
        forgetAccount: Effect.fn('SubmissionsAccountData.forgetAccount')(function* (userId) {
          yield* examFeedbackRepository.forget(userId)
          yield* submissionRepository.anonymizeAuthor(userId)
        }),
      })
    }),
  )
}
