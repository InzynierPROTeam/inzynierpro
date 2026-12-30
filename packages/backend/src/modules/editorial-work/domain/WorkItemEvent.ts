import type { Uuid } from '@inzpro/domain/common/id'
import {
  recalledOrigin,
  newCandidate,
  rejectedCandidate,
  notAQuestion,
} from '@inzpro/domain/modules/candidates/candidate'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { RecalledQuestionPosition } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { assessmentCandidate } from '@inzpro/domain/modules/work-items/work-item'
import type {
  Assessment,
  RedactionField,
  WorkItemId,
  WorkPriority,
  WorkStatus,
} from '@inzpro/domain/modules/work-items/work-item'
import { Data, type DateTime, Option } from 'effect'

import type { AttachedSource, ItemTarget } from './WorkItem.js'

type RedactedField = {
  readonly itemId: WorkItemId
  readonly sourceId: Uuid
  readonly position: number
  readonly field: RedactionField
  readonly redactionId: Uuid
}

export type RecalledMaterial = {
  readonly label: string
  readonly kind: 'oral' | 'written'
  readonly question: string
  readonly note: string | null
  readonly generalChamberId: Uuid
  readonly districtChamberId: Uuid | null
  readonly examSessionId: Uuid
  readonly qualificationPathId: Uuid
}

export type WorkItemEvent = Data.TaggedEnum<{
  Assigned: { readonly itemId: WorkItemId; readonly assigneeId: Option.Option<UserId> }
  Prioritized: { readonly itemId: WorkItemId; readonly priority: WorkPriority }
  NoteAdded: { readonly itemId: WorkItemId; readonly note: string }
  StatusChanged: {
    readonly itemId: WorkItemId
    readonly status: WorkStatus
    readonly reason: Option.Option<string>
  }
  SourceAttached: {
    readonly itemId: WorkItemId
    readonly source: AttachedSource
    readonly pathId: Option.Option<QualificationPathId>
  }
  SourceDetached: { readonly itemId: WorkItemId; readonly sourceId: Uuid }
  SourceMoved: {
    readonly itemId: WorkItemId
    readonly toItemId: WorkItemId
    readonly source: AttachedSource
  }
  Merged: { readonly itemId: WorkItemId; readonly toItemId: WorkItemId }
  TargetAdded: { readonly itemId: WorkItemId; readonly target: ItemTarget }
  RecallAssessed: {
    readonly recall: RecalledMaterial
    readonly itemId: WorkItemId
    readonly sourceId: Uuid
    readonly position: RecalledQuestionPosition
    readonly assessment: Assessment
    readonly questionId: Option.Option<Uuid>
  }
  TextRedacted: RedactedField
  TextRestored: RedactedField
  FixLinked: {
    readonly itemId: WorkItemId
    readonly type: QuestionContentRevisionKind
    readonly revisionId: Uuid
    readonly at: DateTime.Utc
  }
  FixPublished: {
    readonly itemId: WorkItemId
    readonly revisionId: Uuid
    readonly at: DateTime.Utc
  }
  QuestionDeveloped: {
    readonly itemId: WorkItemId
    readonly sourceId: Uuid
    readonly position: RecalledQuestionPosition
    readonly type: QuestionContentRevisionKind
    readonly questionId: Uuid
  }
}>

export const WorkItemEvent = Data.taggedEnum<WorkItemEvent>()

export const candidateChangeFor = (assessment: Assessment) =>
  assessment === assessmentCandidate
    ? ({
        origin: recalledOrigin,
        status: newCandidate,
        reason: Option.none<string>(),
        note: Option.none<string>(),
      } as const)
    : ({
        status: rejectedCandidate,
        from: newCandidate,
        reason: Option.some(notAQuestion),
        note: Option.some('Zmieniono ocenę pytania z egzaminu.'),
      } as const)

export type RecallChange = ReturnType<typeof candidateChangeFor>
