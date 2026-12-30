import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { submitCandidatesOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Context, Effect, Layer } from 'effect'
import { StaffChanges, type StaffPermissionMissing } from '~backend/modules/staff/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  CandidateRepository,
  type Receipt,
  type CandidateSubmission,
} from './ports/CandidateRepository.js'

const manualOrigin = 'manual'

type Submitted = {
  readonly batchId: Receipt['batchId']
  readonly candidates: readonly [Receipt, ...Receipt[]]
}

export class CandidateIntakeService extends Context.Service<
  CandidateIntakeService,
  {
    readonly submit: (
      actorId: UserId,
      input: CandidateSubmission,
    ) => Effect.Effect<Submitted, InfrastructureError | StaffPermissionMissing>
  }
>()('backend/editorial-work/CandidateIntakeService') {
  static readonly layer = Layer.effect(
    CandidateIntakeService,
    Effect.gen(function* () {
      const staffChanges = yield* StaffChanges
      const candidateRepository = yield* CandidateRepository

      return CandidateIntakeService.of({
        submit: Effect.fn('EditorialWork.CandidateIntakeService.submit')(
          function* (actorId, input) {
            return yield* staffChanges.perform(
              actorId,
              contentEditPermission,
              candidateRepository.submit(actorId, input),
              result => ({
                operation:
                  input.origin === manualOrigin ? 'add_candidate' : submitCandidatesOperation,
                resourceId:
                  input.origin === manualOrigin ? result.candidates[0].id : result.batchId,
              }),
            )
          },
        ),
      })
    }),
  )
}
