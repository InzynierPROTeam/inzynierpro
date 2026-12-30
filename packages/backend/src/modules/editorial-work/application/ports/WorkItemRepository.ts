import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import type { SyllabusEditionId } from '@inzpro/domain/modules/learning-content/syllabus'
import type {
  WorkItemId,
  WorkKind,
  WorkPriority,
  WorkStatus,
} from '@inzpro/domain/modules/work-items/work-item'
import { type Array as Arr, Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { CheckedSource, WorkItem } from '../../domain/WorkItem.js'
import type { RecallChange } from '../../domain/WorkItemEvent.js'
import type { WorkItemEvent } from '../../domain/WorkItemEvent.js'
import type { HistoryEntry } from '../../domain/WorkItemHistory.js'

export type NewWorkItem = {
  readonly kind: WorkKind
  readonly title: Option.Option<string>
  readonly description: string
  readonly priority: WorkPriority
  readonly status: WorkStatus
  readonly previousId: Option.Option<WorkItemId>
  readonly questionId: Option.Option<Uuid>
}

export type LatestIssue = { readonly id: WorkItemId; readonly status: WorkStatus }

export class WorkItemRepository extends Context.Service<
  WorkItemRepository,
  {
    readonly lockTargetsOf: (id: WorkItemId) => Effect.Effect<void, InfrastructureError>
    readonly lockTarget: (targetId: Uuid) => Effect.Effect<void, InfrastructureError>
    readonly lock: (id: WorkItemId) => Effect.Effect<Option.Option<WorkItem>, InfrastructureError>
    readonly lockLatestIssue: (
      questionId: Uuid,
    ) => Effect.Effect<Option.Option<LatestIssue>, InfrastructureError>
    readonly findFixLinks: (
      revisionId: Uuid,
    ) => Effect.Effect<ReadonlyArray<WorkItemId>, InfrastructureError>
    readonly lockTargetsOfQuestion: (questionId: Uuid) => Effect.Effect<void, InfrastructureError>
    readonly findActiveItemsAbout: (
      questionId: Uuid,
    ) => Effect.Effect<ReadonlyArray<WorkItemId>, InfrastructureError>
    readonly lockEditionReviews: (
      editionId: DocumentEditionId,
    ) => Effect.Effect<ReadonlyArray<WorkItemId>, InfrastructureError>
    readonly lockSyllabusReviews: (
      editionId: SyllabusEditionId,
    ) => Effect.Effect<ReadonlyArray<WorkItemId>, InfrastructureError>
    readonly hasBuildReview: (buildId: EliBuildId) => Effect.Effect<boolean, InfrastructureError>
    readonly create: (item: NewWorkItem) => Effect.Effect<WorkItemId, InfrastructureError>
    readonly addBuildSource: (
      id: WorkItemId,
      buildId: EliBuildId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly addCheckedSources: (
      id: WorkItemId,
      sources: Arr.NonEmptyReadonlyArray<CheckedSource>,
    ) => Effect.Effect<void, InfrastructureError>
    readonly applyRecall: (
      event: Extract<WorkItemEvent, { readonly _tag: 'RecallAssessed' }>,
      change: RecallChange,
    ) => Effect.Effect<
      { readonly relatedId: Option.Option<Uuid>; readonly changedId: Option.Option<Uuid> },
      InfrastructureError
    >
    readonly recordRecall: (
      actorId: Option.Option<UserId>,
      candidateId: Uuid,
      change: RecallChange,
    ) => Effect.Effect<void, InfrastructureError>
    readonly save: (
      events: ReadonlyArray<WorkItemEvent>,
    ) => Effect.Effect<void, InfrastructureError>
    readonly addHistoryEvents: (
      actorId: Option.Option<UserId>,
      entries: ReadonlyArray<HistoryEntry>,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/editorial-work/WorkItemRepository') {}
