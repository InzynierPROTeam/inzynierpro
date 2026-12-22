import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import type { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import type {
  WorkItemId,
  RedactionField,
  WorkPriority,
  WorkStatus,
  WorkKind,
  Assessment,
  WorkSourceType,
  WorkTargetType,
  workKindEditionReview,
  workKindReferenceCheck,
  workTargetDocumentEdition,
  workSourceEliBuild,
  workStatusMerged,
  workKindTask,
} from '@inzpro/domain/modules/work-items/work-item'
import { Context, type Effect, type Option } from 'effect'
import type { SubmissionReference } from '~backend/modules/submissions/domain/SubmissionModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

type Write<A = void> = Effect.Effect<A, InfrastructureError>

export type LockedItem = {
  id: WorkItemId
  status: WorkStatus
  kind: WorkKind
  resolvingRevisionId: Option.Option<Uuid>
  targetTypes: ReadonlyArray<WorkTargetType>
  sources: ReadonlyArray<SubmissionReference>
}

type EventFields = {
  value?: string
  sourceId?: Uuid
  relatedId?: Uuid
  position?: number
  assigneeId?: Option.Option<UserId>
}

export type EventData = EventFields &
  (
    | { kind: 'status'; value: WorkStatus }
    | { kind: 'priority'; value: WorkPriority }
    | { kind: 'assignment'; assigneeId: Option.Option<UserId> }
    | { kind: 'note'; value: string }
    | { kind: 'attached'; value: WorkSourceType; sourceId: Uuid }
    | { kind: 'detached'; sourceId: Uuid }
    | { kind: 'moved'; sourceId: Uuid; relatedId: WorkItemId; value: 'in' | 'out' }
    | { kind: 'merged'; relatedId: WorkItemId; value: 'in' | 'out' }
    | {
        kind: 'redaction' | 'restored'
        value: RedactionField
        sourceId: Uuid
        position: number
        relatedId: Uuid
      }
    | {
        kind: 'assessment'
        value: Assessment
        sourceId: Uuid
        position: number
        questionId: Option.Option<Uuid>
      }
  )

export class WorkRepository extends Context.Service<
  WorkRepository,
  {
    lockUnreviewedBuild: (type: typeof workSourceEliBuild) => Write<
      Option.Option<{
        buildId: EliBuildId
        editionId: DocumentEditionId
        published: boolean
      }>
    >
    hasBuildReview: (type: typeof workSourceEliBuild, buildId: EliBuildId) => Write<boolean>
    createReview: (input: {
      kind: typeof workKindEditionReview | typeof workKindReferenceCheck
      priority: WorkPriority
      status: WorkStatus
    }) => Write<WorkItemId>
    addReviewTarget: (
      id: WorkItemId,
      type: typeof workTargetDocumentEdition | QuestionContentRevisionKind,
      targetId: Uuid,
    ) => Write
    addReviewSource: (id: WorkItemId, type: typeof workSourceEliBuild, buildId: EliBuildId) => Write
    lockEditionReviews: (
      editionId: DocumentEditionId,
      kind: typeof workKindEditionReview,
      type: typeof workTargetDocumentEdition,
      statuses: ReadonlyArray<WorkStatus>,
    ) => Write<ReadonlyArray<WorkItemId>>
    create: (task: Task & { kind: typeof workKindTask }) => Write<WorkItemId>
    target: (id: WorkItemId, type: QuestionContentRevisionKind, targetId: Uuid) => Write<boolean>
    move: (from: WorkItemId, to: WorkItemId, source: SubmissionReference) => Write
    merge: (from: WorkItemId, to: WorkItemId, status: typeof workStatusMerged) => Write
    detach: (id: WorkItemId, source: SubmissionReference) => Write
    assess: (evaluation: Evaluation) => Write<boolean>
    lockIdentities: (id: WorkItemId) => Write
    hasActiveSuccessor: (id: WorkItemId) => Write<boolean>
    lock: (id: WorkItemId) => Write<Option.Option<LockedItem>>
    record: (actor: Option.Option<UserId>, id: WorkItemId, event: EventData) => Write
    assign: (id: WorkItemId, user: Option.Option<UserId>) => Write
    prioritize: (id: WorkItemId, priority: WorkPriority) => Write
    transition: (id: WorkItemId, status: WorkStatus) => Write
  }
>()('api/modules/work-items/WorkRepository') {}

export type Task = {
  title: string
  description: string
  priority: WorkPriority
  targets: ReadonlyArray<{ type: QuestionContentRevisionKind; targetId: Uuid }>
}

export type Evaluation = {
  sourceId: Uuid
  position: number
  assessment: Assessment
  questionId: Option.Option<Uuid>
}
