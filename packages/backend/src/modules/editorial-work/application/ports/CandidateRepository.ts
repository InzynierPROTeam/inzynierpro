import { Uuid } from '@inzpro/domain/common/id'
import { type CandidateStatus, CandidateKind } from '@inzpro/domain/modules/candidates/candidate'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, Schema, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ClaimFilters } from '../../domain/ClaimFilters.js'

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
  readonly status: 'new' | 'needs_review' | 'rejected' | 'duplicate' | 'converted'
  readonly target?: {
    readonly targetId: Uuid
    readonly targetType: 'candidate' | 'question' | 'draft'
  }
  readonly note?: string
  readonly reason?: string
}

export type Reopening = {
  readonly from: readonly ['converted', 'duplicate']
  readonly to: 'new'
  readonly note: string
}

export type Receipt = {
  readonly id: Uuid
  readonly batchId: Uuid
  readonly status: CandidateStatus
}

export class CandidateRepository extends Context.Service<
  CandidateRepository,
  {
    readonly convert: (
      actorId: UserId,
      ids: readonly Uuid[],
      kind: CandidateKind,
      revisionId: Uuid,
      converted: 'converted',
      note?: string,
    ) => Stored<boolean>
    readonly reopen: (
      actorId: UserId,
      removedIds: readonly Uuid[],
      reopening: Reopening,
    ) => Stored<void>
    readonly recommendations: (
      ids: readonly Uuid[],
      kind: CandidateKind,
      scopeId: Uuid,
    ) => Stored<readonly QualificationPathId[]>
    readonly expire: (status: 'new') => Stored<void>
    readonly claim: (
      actorId: UserId,
      filters: typeof ClaimFilters.Type,
      claimedStatus: 'claimed',
    ) => Stored<readonly (Receipt & { readonly kind: CandidateKind; readonly question: string })[]>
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
      claimant?: UserId,
      target?: Decision['target'],
    ) => Stored<boolean>
  }
>()('backend/editorial-work/CandidateRepository') {}
