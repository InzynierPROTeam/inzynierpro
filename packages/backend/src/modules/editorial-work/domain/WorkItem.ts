import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { RecalledQuestionPosition } from '@inzpro/domain/modules/submissions/recalled-question-set'
import type { ChamberDataReason } from '@inzpro/domain/modules/work-items/chamber-data-check'
import type {
  Assessment,
  WorkItemCount,
  WorkItemId,
  WorkKind,
  WorkPriority,
  WorkSource,
  WorkSourceCount,
  WorkStatus,
  WorkTargetType,
} from '@inzpro/domain/modules/work-items/work-item'
import type { DateTime, Option } from 'effect'

export type QuestionTarget = {
  readonly type: QuestionContentRevisionKind
  readonly targetId: Uuid
}

export type ItemTarget = { readonly type: WorkTargetType; readonly targetId: Uuid }

export type WorkSourceRef = { readonly type: WorkSource; readonly id: Uuid }

export type AttachedSource = WorkSourceRef & {
  readonly question: Option.Option<QuestionTarget>
}

export type CheckedSource = WorkSourceRef & {
  readonly pathId: Option.Option<QualificationPathId>
}

export type RecallPosition = {
  readonly sourceId: Uuid
  readonly position: RecalledQuestionPosition
}

export type WorkItem = {
  readonly id: WorkItemId
  readonly kind: WorkKind
  readonly status: WorkStatus
  readonly priority: WorkPriority
  readonly assigneeId: Option.Option<UserId>
  readonly targets: ReadonlyArray<ItemTarget>
  readonly sources: ReadonlyArray<AttachedSource>
  readonly unattached: ReadonlyArray<WorkSourceRef>
  readonly candidates: ReadonlyArray<RecallPosition>
  readonly hasPublishedFix: boolean
  readonly hasPublishedOwnFix: boolean
  readonly hasActiveSuccessor: boolean
}

export type WorkItemView = {
  readonly id: WorkItemId
  readonly title: Option.Option<string>
  readonly chamberDataReason: Option.Option<ChamberDataReason>
  readonly description: string
  readonly kind: WorkKind
  readonly status: WorkStatus
  readonly priority: WorkPriority
  readonly assigneeId: Option.Option<UserId>
  readonly assigneeName: Option.Option<string>
  readonly needsReassignment: boolean
  readonly submissionCount: WorkSourceCount
  readonly createdAt: DateTime.Utc
  readonly updatedAt: DateTime.Utc
  readonly previousId: Option.Option<WorkItemId>
  readonly resolvingRevisionId: Option.Option<Uuid>
  readonly mergedInto: Option.Option<WorkItemId>
}

export type WorkItemDescription = {
  readonly item: WorkItemView
  readonly questions: ReadonlyArray<QuestionTarget>
}

export type WorkCounts = {
  readonly mine: WorkItemCount
  readonly unassigned: WorkItemCount
}

export type WorkItemSource = {
  readonly type: WorkSource
  readonly id: Uuid
  readonly path: Option.Option<string>
  readonly attached: boolean
}

export type RecallAssessment = {
  readonly sourceId: Uuid
  readonly position: RecalledQuestionPosition
  readonly assessment: Assessment
  readonly questionId: Option.Option<Uuid>
}
