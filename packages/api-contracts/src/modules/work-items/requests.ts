import { Uuid } from '@inzpro/domain/common/id'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { maxRecalledQuestionsPerSet } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { EditorReply } from '@inzpro/domain/modules/submissions/submission'
import {
  WorkKind,
  WorkPriority,
  WorkStatus,
  workAssigneeValues,
  workTransitionStatusValues,
  workSortValues,
  WorkItemId,
  Assessment,
  RedactionField,
  workSearchMaxLength,
  workTextMaxLength,
  workStatusActive,
} from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { OffsetPagination, offsetSort } from '~api-contracts/utils/pagination.js'

export const WorkQuery = Schema.Struct({
  ...OffsetPagination.fields,
  ...offsetSort(workSortValues).fields,
  status: Schema.optional(Schema.Union([WorkStatus, Schema.Literal(workStatusActive)])),
  kind: Schema.optional(WorkKind),
  priority: Schema.optional(WorkPriority),
  sourceId: Schema.optional(Uuid),
  pathId: Schema.optional(QualificationPathId),
  assignee: Schema.optional(Schema.Union([UserId, Schema.Literals(workAssigneeValues)])),
})

export type WorkQuery = typeof WorkQuery.Type

const choiceSearch = Schema.optional(Schema.String.check(Schema.isMaxLength(workSearchMaxLength)))

export const WorkAssigneesQuery = Schema.Struct({
  ...OffsetPagination.fields,
  search: choiceSearch,
  id: Schema.optional(UserId),
})

export type WorkAssigneesQuery = typeof WorkAssigneesQuery.Type

export const WorkPathsQuery = Schema.Struct({
  ...OffsetPagination.fields,
  search: choiceSearch,
  id: Schema.optional(QualificationPathId),
})

export type WorkPathsQuery = typeof WorkPathsQuery.Type

export const WorkTargetsQuery = Schema.Struct({
  ...OffsetPagination.fields,
  targetId: Schema.optional(Uuid),
})

export type WorkTargetsQuery = typeof WorkTargetsQuery.Type

export const WorkParams = Schema.Struct({ id: WorkItemId })

export type WorkParams = typeof WorkParams.Type

const WorkText = Schema.String.check(Schema.isPattern(/\S/), Schema.isMaxLength(workTextMaxLength))

export const AssignWorkPayload = Schema.Struct({ assigneeId: Schema.NullOr(UserId) })

export type AssignWorkPayload = typeof AssignWorkPayload.Type

export const PrioritizeWorkPayload = Schema.Struct({ priority: WorkPriority })

export type PrioritizeWorkPayload = typeof PrioritizeWorkPayload.Type

export const NoteWorkPayload = Schema.Struct({ note: WorkText })

export type NoteWorkPayload = typeof NoteWorkPayload.Type

export const ChangeWorkStatusPayload = Schema.Struct({
  status: Schema.Literals(workTransitionStatusValues),
  reply: Schema.NullOr(EditorReply),
  overrides: Schema.Array(Schema.Struct({ sourceId: Uuid, reply: EditorReply })),
})

export type ChangeWorkStatusPayload = typeof ChangeWorkStatusPayload.Type

export const CatalogueQuery = Schema.Struct({
  ...OffsetPagination.fields,
  search: Schema.String.check(Schema.isMaxLength(workSearchMaxLength)),
})

export type CatalogueQuery = typeof CatalogueQuery.Type

export const CreateTaskPayload = Schema.Struct({
  title: WorkText,
  description: Schema.String.check(Schema.isMaxLength(workTextMaxLength)),
  priority: WorkPriority,
  targets: Schema.Array(Schema.Struct({ type: QuestionContentRevisionKind, targetId: Uuid })),
})

export type CreateTaskPayload = typeof CreateTaskPayload.Type

export const MoveSourcePayload = Schema.Struct({ targetId: WorkItemId, sourceId: Uuid })

export type MoveSourcePayload = typeof MoveSourcePayload.Type

export const MergeWorkPayload = Schema.Struct({ targetId: WorkItemId })

export type MergeWorkPayload = typeof MergeWorkPayload.Type

export const DetachSourcePayload = Schema.Struct({ sourceId: Uuid, reply: EditorReply })

export type DetachSourcePayload = typeof DetachSourcePayload.Type

export const AssessRecallPayload = Schema.Struct({
  sourceId: Uuid,
  position: Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: maxRecalledQuestionsPerSet })),
  assessment: Assessment,
  questionId: Schema.NullOr(Uuid),
})

export type AssessRecallPayload = typeof AssessRecallPayload.Type

export const OriginalParams = Schema.Struct({ ...WorkParams.fields, redactionId: Uuid })

export type OriginalParams = typeof OriginalParams.Type

export const RedactFieldPayload = Schema.Struct({
  sourceId: Uuid,
  position: Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: maxRecalledQuestionsPerSet })),
  field: RedactionField,
})

export type RedactFieldPayload = typeof RedactFieldPayload.Type

export const RestoreFieldPayload = Schema.Struct({ redactionId: Uuid })

export type RestoreFieldPayload = typeof RestoreFieldPayload.Type

export const NoReferenceImpactPayload = Schema.Struct({
  fragment: Schema.Struct({
    beforeAddress: Schema.NullOr(DocumentSectionAddress),
    afterAddress: Schema.NullOr(DocumentSectionAddress),
  }).check(
    Schema.makeFilter(
      fragment => fragment.beforeAddress !== null || fragment.afterAddress !== null,
      { message: 'A fragment pair requires at least one address.' },
    ),
  ),
  reasoning: VerificationReasoning,
})

export const ConfirmReferenceCheckPayload = Schema.Struct({ reasoning: VerificationReasoning })
