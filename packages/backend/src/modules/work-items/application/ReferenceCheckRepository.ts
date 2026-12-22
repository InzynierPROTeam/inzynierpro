import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import type { WorkItemId, WorkStatus } from '@inzpro/domain/modules/work-items/work-item'
import { Context, type Effect } from 'effect'
import type {
  EditionPair,
  FragmentVersionPair,
} from '~backend/modules/learning-content/domain/EditionImpactModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ReferenceCheck } from '../domain/ReferenceCheckModel.js'

type Write<A = void> = Effect.Effect<A, InfrastructureError>

export class ReferenceCheckRepository extends Context.Service<
  ReferenceCheckRepository,
  {
    readonly updateFragments: (check: ReferenceCheck) => Write
    readonly add: (check: ReferenceCheck) => Write
    readonly lockActive: (
      pair: EditionPair,
      statuses: ReadonlyArray<WorkStatus>,
    ) => Write<ReadonlyArray<ReferenceCheck>>
    readonly addDecision: (
      check: ReferenceCheck,
      fragment: FragmentVersionPair,
      author: UserId,
      reasoning: typeof VerificationReasoning.Type,
    ) => Write
    readonly addVerification: (
      itemId: WorkItemId,
      author: UserId,
      reasoning: typeof VerificationReasoning.Type,
    ) => Write
  }
>()('api/modules/work-items/ReferenceCheckRepository') {}
