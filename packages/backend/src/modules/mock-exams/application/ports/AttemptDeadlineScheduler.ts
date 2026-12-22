import type { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export type AttemptDeadline = {
  readonly attemptId: MockExamAttemptId
  readonly userId: UserId
  readonly deadline: DateTimeUtc
}

export class AttemptDeadlineScheduler extends Context.Service<
  AttemptDeadlineScheduler,
  {
    readonly schedule: (deadline: AttemptDeadline) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/mock-exams/AttemptDeadlineScheduler') {}
