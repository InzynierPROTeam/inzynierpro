import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import type { WorkItemId, WorkStatus } from '@inzpro/domain/modules/work-items/work-item'
import { Context, type Effect } from 'effect'
import type {
  EditionPair,
  FragmentVersionPair,
} from '~api/modules/learning-content/domain/edition-impact.model.js'

import type { ReferenceCheck } from '../domain/reference-check.model.js'
import type { WorkError } from './errors.js'

type Write<A = void> = Effect.Effect<A, WorkError>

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
