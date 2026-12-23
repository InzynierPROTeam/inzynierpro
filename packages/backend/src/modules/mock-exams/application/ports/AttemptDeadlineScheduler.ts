import type { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { AttemptKey } from '../../domain/MockExamAttempt.js'

export type AttemptDeadline = AttemptKey & { readonly deadline: DateTimeUtc }

export class AttemptDeadlineScheduler extends Context.Service<
  AttemptDeadlineScheduler,
  {
    readonly schedule: (deadline: AttemptDeadline) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/mock-exams/AttemptDeadlineScheduler') {}
