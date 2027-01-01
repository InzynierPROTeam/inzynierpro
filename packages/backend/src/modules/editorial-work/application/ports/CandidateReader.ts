import type { Uuid } from '@inzpro/domain/common/id'
import type { OffsetPage } from '@inzpro/domain/common/pagination'
import type {
  CandidateStatus,
  CandidateKind,
  CandidateOrigin,
} from '@inzpro/domain/modules/candidates/candidate'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, type Schema, type Effect, type Option, type DateTime } from 'effect'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { CategoryReview } from '../../domain/CategoryReview.js'
import type { EditorialFilters } from '../../domain/ClaimFilters.js'

type Stored<A> = Effect.Effect<A, InfrastructureError>

type Page = OffsetPageRequest<never>

type Summary = {
  readonly id: Uuid
  readonly batchId: Uuid
  readonly status: CandidateStatus
  readonly kind: CandidateKind
  readonly snippet?: string | undefined
  readonly approximate?: boolean | undefined
  readonly question: string
  readonly origin: CandidateOrigin
  readonly label: string
}

type Detail = Summary & {
  readonly claimedBy: Option.Option<UserId>
  readonly claimExpiresAt: Option.Option<DateTime.Utc>
  readonly metadata: Schema.JsonObject
  readonly links: ReadonlyArray<{
    readonly questionId: Uuid | null
    readonly targetId: Uuid
    readonly targetType: string
  }>
  readonly images: ReadonlyArray<{ readonly assetId: Uuid; readonly storageKey: string }>
}

export type BatchFilters = Page & {
  readonly id?: Uuid | undefined
  readonly search?: string | undefined
}

export type CandidateFilters = Page & {
  readonly search?: string | undefined
  readonly batchId?: Uuid | undefined
  readonly kind?: CandidateKind | undefined
  readonly status?: CandidateStatus | undefined
  readonly origin?: CandidateOrigin | undefined
}

export class CandidateReader extends Context.Service<
  CandidateReader,
  {
    readonly categoryReview: (id: Uuid) => Stored<
      Option.Option<{
        readonly review: CategoryReview
        readonly workItemId: Option.Option<WorkItemId>
        readonly description: Option.Option<string>
      }>
    >
    readonly batches: (query: BatchFilters) => Stored<
      OffsetPage<{
        readonly id: Uuid
        readonly label: string
        readonly origin: CandidateOrigin
        readonly count: number
      }>
    >
    readonly list: (query: CandidateFilters) => Stored<OffsetPage<Summary>>
    readonly history: (
      id: Uuid,
      page: Page,
    ) => Stored<
      OffsetPage<{
        readonly id: Uuid
        readonly status: CandidateStatus
        readonly actorId: Option.Option<UserId>
        readonly reason: Option.Option<string>
        readonly note: Option.Option<string>
        readonly createdAt: DateTime.Utc
      }>
    >
    readonly progress: (filters: typeof EditorialFilters.Type) => Stored<{
      readonly editing: number
      readonly needsReview: number
      readonly converted: number
      readonly candidates: number
    }>
    readonly forDraft: (revisionId: Uuid) => Stored<readonly Uuid[]>
    readonly matches: (id: Uuid) => Stored<
      ReadonlyArray<{
        readonly id: Uuid
        readonly kind: string
        readonly question: string
        readonly state: string
        readonly reasons: readonly string[]
        readonly revisionId: Uuid | null
      }>
    >
    readonly find: (id: Uuid) => Stored<Option.Option<Detail>>
  }
>()('backend/editorial-work/CandidateReader') {}
