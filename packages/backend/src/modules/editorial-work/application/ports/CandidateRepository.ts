import type { Uuid } from '@inzpro/domain/common/id'
import type { CandidateStatus, CandidateKind } from '@inzpro/domain/modules/candidates/candidate'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, type Schema, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

type Stored<A> = Effect.Effect<A, InfrastructureError>

export type CandidateInput = {
  readonly kind: CandidateKind
  readonly question: string
  readonly metadata: Schema.JsonObject
}

export type CandidateSubmission = {
  readonly origin: 'manual' | 'mcp'
  readonly label: string
  readonly description?: string | undefined
  readonly candidates: readonly [CandidateInput, ...CandidateInput[]]
}

export type Decision = {
  readonly status: 'new' | 'needs_review' | 'rejected'
  readonly note?: string
  readonly reason?: string
}

export type Receipt = {
  readonly id: Uuid
  readonly batchId: Uuid
  readonly status: CandidateStatus
}

export class CandidateRepository extends Context.Service<
  CandidateRepository,
  {
    readonly saveProposal: (id: WorkItemId, proposal: Schema.JsonObject) => Stored<void>
    readonly lockReview: (id: Uuid) => Stored<void>
    readonly approve: (id: Uuid, actorId: UserId, mappings: Schema.JsonObject) => Stored<void>
    readonly submit: (
      input: CandidateSubmission,
    ) => Stored<{ readonly batchId: Uuid; readonly candidates: readonly [Receipt, ...Receipt[]] }>
    readonly record: (actorId: UserId, id: Uuid, input: Decision) => Stored<void>
    readonly decide: (
      id: Uuid,
      status: Decision['status'],
      sources: readonly CandidateStatus[],
    ) => Stored<boolean>
  }
>()('backend/editorial-work/CandidateRepository') {}
