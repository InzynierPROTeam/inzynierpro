import type { Uuid } from '@inzpro/domain/common/id'
import type { OffsetPage } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import type { SyllabusEditionId } from '@inzpro/domain/modules/learning-content/syllabus'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type {
  WorkEvent,
  WorkItemId,
  WorkKind,
  WorkPriority,
  WorkSort,
  WorkStatus,
  workStatusActive,
} from '@inzpro/domain/modules/work-items/work-item'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  QuestionTarget,
  RecallAssessment,
  WorkCounts,
  WorkItemSource,
  WorkItemView,
} from '../../domain/WorkItem.js'

export type QueueFilter = OffsetPageRequest<WorkSort> & {
  readonly status?: WorkStatus | typeof workStatusActive | undefined
  readonly kind?: WorkKind | undefined
  readonly priority?: WorkPriority | undefined
  readonly sourceId?: Uuid | undefined
  readonly pathId?: QualificationPathId | undefined
  readonly assignee?: UserId | 'me' | 'unassigned' | undefined
}

export type AssigneeFilter = OffsetPageRequest<never> & {
  readonly search?: string | undefined
  readonly id?: UserId | undefined
}

export type WorkPathFilter = OffsetPageRequest<never> & {
  readonly search?: string | undefined
  readonly id?: QualificationPathId | undefined
}

export type TargetFilter = OffsetPageRequest<never> & {
  readonly targetId?: Uuid | undefined
}

export type WorkHistoryEntry = {
  readonly id: Uuid
  readonly kind: WorkEvent
  readonly actor: Option.Option<string>
  readonly value: Option.Option<string>
  readonly sourceId: Option.Option<Uuid>
  readonly relatedId: Option.Option<Uuid>
  readonly assignee: Option.Option<string>
  readonly position: Option.Option<number>
  readonly reason: Option.Option<string>
  readonly createdAt: DateTime.Utc
}

export type EditionReviewLinks = {
  readonly editionId: DocumentEditionId
  readonly buildId: EliBuildId
}

export class WorkItemReader extends Context.Service<
  WorkItemReader,
  {
    readonly find: (
      id: WorkItemId,
    ) => Effect.Effect<Option.Option<WorkItemView>, InfrastructureError>
    readonly list: (
      userId: UserId,
      filter: QueueFilter,
    ) => Effect.Effect<OffsetPage<WorkItemView>, InfrastructureError>
    readonly counts: (userId: UserId) => Effect.Effect<WorkCounts, InfrastructureError>
    readonly assignees: (
      filter: AssigneeFilter,
    ) => Effect.Effect<
      OffsetPage<{ readonly id: UserId; readonly name: string }>,
      InfrastructureError
    >
    readonly paths: (
      filter: WorkPathFilter,
    ) => Effect.Effect<
      OffsetPage<{ readonly id: QualificationPathId; readonly name: string }>,
      InfrastructureError
    >
    readonly history: (
      id: WorkItemId,
      page: OffsetPageRequest<never>,
    ) => Effect.Effect<OffsetPage<WorkHistoryEntry>, InfrastructureError>
    readonly targets: (
      id: WorkItemId,
      filter: TargetFilter,
    ) => Effect.Effect<OffsetPage<QuestionTarget>, InfrastructureError>
    readonly sources: (
      id: WorkItemId,
      page: OffsetPageRequest<never>,
    ) => Effect.Effect<OffsetPage<WorkItemSource>, InfrastructureError>
    readonly assessments: (
      sourceIds: ReadonlyArray<Uuid>,
    ) => Effect.Effect<ReadonlyArray<RecallAssessment>, InfrastructureError>
    readonly syllabusReview: (
      id: WorkItemId,
    ) => Effect.Effect<Option.Option<SyllabusEditionId>, InfrastructureError>
    readonly editionReview: (
      id: WorkItemId,
    ) => Effect.Effect<Option.Option<EditionReviewLinks>, InfrastructureError>
  }
>()('backend/editorial-work/WorkItemReader') {}
