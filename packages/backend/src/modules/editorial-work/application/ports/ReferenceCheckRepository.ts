import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import type { WorkItemId, WorkStatus } from '@inzpro/domain/modules/work-items/work-item'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  CheckedEditions,
  FragmentAddresses,
  ReferenceCheck,
} from '../../domain/ReferenceCheck.js'

export class ReferenceCheckRepository extends Context.Service<
  ReferenceCheckRepository,
  {
    readonly lockActive: (
      editions: CheckedEditions,
      statuses: ReadonlyArray<WorkStatus>,
    ) => Effect.Effect<ReadonlyArray<ReferenceCheck>, InfrastructureError>
    readonly lockActiveOfEdition: (
      editionId: DocumentEditionId,
      statuses: ReadonlyArray<WorkStatus>,
    ) => Effect.Effect<ReadonlyArray<ReferenceCheck>, InfrastructureError>
    readonly removeOfEdition: (
      editionId: DocumentEditionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly add: (check: ReferenceCheck) => Effect.Effect<void, InfrastructureError>
    readonly updateFragments: (check: ReferenceCheck) => Effect.Effect<void, InfrastructureError>
    readonly addDecision: (
      check: ReferenceCheck,
      fragment: FragmentAddresses,
      authorId: UserId,
      reasoning: typeof VerificationReasoning.Type,
    ) => Effect.Effect<void, InfrastructureError>
    readonly addVerification: (
      id: WorkItemId,
      authorId: UserId,
      reasoning: typeof VerificationReasoning.Type,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/editorial-work/ReferenceCheckRepository') {}
