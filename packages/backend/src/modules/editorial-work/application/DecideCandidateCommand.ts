import type { Uuid } from '@inzpro/domain/common/id'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { candidateDecisionSources } from '@inzpro/domain/modules/candidates/candidate'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema, Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { CandidateRepository, type Decision } from './ports/CandidateRepository.js'

class RefusedDecision extends Schema.TaggedError<
  RefusedDecision,
  { readonly brand: unique symbol }
>()('RefusedDecision', {}) {}

type Input = { readonly actorId: UserId; readonly input: Decision; readonly id: Uuid }

export const execute = Effect.fn('EditorialWork.DecideCandidateCommand.execute')(function* ({
  actorId,
  id,
  input,
}: Input) {
  const staffChanges = yield* StaffChanges
  const candidateRepository = yield* CandidateRepository

  return yield* (yield* Transaction)
    .run(
      staffChanges.perform(
        actorId,
        contentEditPermission,
        Effect.gen(function* () {
          const changed = yield* candidateRepository.decide(
            id,
            input.status,
            candidateDecisionSources(input.status),
          )

          if (!changed) {
            return yield* new RefusedDecision()
          }

          yield* candidateRepository.record(actorId, id, input)

          return true
        }),
        () => ({
          operation: 'decide_candidate',
          resourceId: id,
        }),
      ),
    )
    .pipe(Effect.catchTag('RefusedDecision', () => Effect.succeed(false)))
})
