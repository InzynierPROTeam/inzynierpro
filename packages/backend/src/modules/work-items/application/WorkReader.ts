import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import type { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { AppReportCategory } from '@inzpro/domain/modules/submissions/app-report'
import type {
  QuestionReportKind,
  QuestionReportLocation,
} from '@inzpro/domain/modules/submissions/question-report'
import type { WordingCertainty } from '@inzpro/domain/modules/submissions/recalled-question-set'
import {
  type WorkItemCount,
  type RedactionField,
  type WorkItemId,
  type WorkEvent,
  type WorkSource,
  type Assessment,
  type WorkSort,
  type WorkStatus,
  type WorkPriority,
  type WorkKind,
  workStatusActive,
} from '@inzpro/domain/modules/work-items/work-item'
import { Context, type Effect, type DateTime, type Option } from 'effect'
import type { OffsetPage, OffsetPageRequest } from '~backend/database/OffsetPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { Item } from '../domain/WorkItemModel.js'

export type AssigneeFilter = OffsetPageRequest<never> & {
  readonly search?: string | undefined
  readonly id?: UserId | undefined
}

export type WorkPathFilter = OffsetPageRequest<never> & {
  readonly search?: string | undefined
  readonly id?: QualificationPathId | undefined
}

export class WorkReader extends Context.Service<
  WorkReader,
  {
    editionReview: (id: WorkItemId) => Effect.Effect<
      Option.Option<{
        editionId: DocumentEditionId
        buildId: EliBuildId
      }>,
      InfrastructureError
    >
    original: (
      item: WorkItemId,
      id: Uuid,
      now: DateTime.Utc,
    ) => Effect.Effect<Option.Option<string>, InfrastructureError>
    counts: (user: UserId) => Effect.Effect<WorkCounts, InfrastructureError>
    assignees: (
      filter: AssigneeFilter,
    ) => Effect.Effect<OffsetPage<{ id: UserId; name: string }>, InfrastructureError>
    paths: (
      filter: WorkPathFilter,
    ) => Effect.Effect<OffsetPage<{ id: QualificationPathId; name: string }>, InfrastructureError>
    history: (
      id: WorkItemId,
      filter: OffsetPageRequest<never>,
    ) => Effect.Effect<OffsetPage<WorkHistoryEntry>, InfrastructureError>
    sources: (
      id: WorkItemId,
      filter: OffsetPageRequest<never>,
    ) => Effect.Effect<OffsetPage<WorkSourceDetails>, InfrastructureError>
    item: (id: WorkItemId) => Effect.Effect<Option.Option<Item>, InfrastructureError>
    targets: (
      id: WorkItemId,
      filter: TargetFilter,
    ) => Effect.Effect<OffsetPage<WorkTarget>, InfrastructureError>
    redactions: (
      id: WorkItemId,
      now: DateTime.Utc,
      filter: OffsetPageRequest<never>,
    ) => Effect.Effect<OffsetPage<WorkRedaction>, InfrastructureError>
    list: (
      user: UserId,
      filter: QueueFilter,
    ) => Effect.Effect<OffsetPage<Item>, InfrastructureError>
  }
>()('api/modules/work-items/WorkReader') {}

type WorkCounts = {
  mine: WorkItemCount
  unassigned: WorkItemCount
}

export type TargetFilter = OffsetPageRequest<never> & { targetId?: Uuid | undefined }

export type WorkTarget = { type: QuestionContentRevisionKind; targetId: Uuid }

export type WorkRedaction = {
  id: Uuid
  sourceId: Uuid
  field: RedactionField
  position: number
  expiresAt: DateTime.Utc
}

export type QueueFilter = OffsetPageRequest<WorkSort> & {
  status?: WorkStatus | typeof workStatusActive | undefined
  kind?: WorkKind | undefined
  priority?: WorkPriority | undefined
  sourceId?: Uuid | undefined
  pathId?: QualificationPathId | undefined
  assignee?: UserId | 'me' | 'unassigned' | undefined
}

export type WorkHistoryEntry = {
  id: Uuid
  kind: WorkEvent
  actor: Option.Option<string>
  value: Option.Option<string>
  sourceId: Option.Option<Uuid>
  relatedId: Option.Option<Uuid>
  assignee: Option.Option<string>
  position: Option.Option<number>
  createdAt: DateTime.Utc
}

export type WorkSourceDetails = {
  recalls: ReadonlyArray<WorkRecall>
  id: Uuid
  type: WorkSource
  path: Option.Option<string>
  category: Option.Option<QuestionReportKind | AppReportCategory>
  comment: Option.Option<string>
  text: Option.Option<string>
  pageUrl: Option.Option<string>
  clientVersion: Option.Option<string>
  location: Option.Option<QuestionReportLocation>
  locationId: Option.Option<Uuid>
  revisionId: Option.Option<Uuid>
  examSession: Option.Option<string>
  chamber: Option.Option<string>
  examPart: Option.Option<ExamPart>
  examDate: Option.Option<DateTime.Utc>
  editorReply: Option.Option<string>
}

type WorkRecall = {
  sourceId: Uuid
  position: number
  text: string
  note: Option.Option<string>
  wordingCertainty: WordingCertainty
  assessment: Option.Option<Assessment>
  questionId: Option.Option<Uuid>
}
