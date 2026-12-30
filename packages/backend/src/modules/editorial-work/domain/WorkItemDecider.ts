import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  type EditorReply,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import {
  type Assessment,
  assessmentCandidate,
  assessmentDuplicate,
  type RedactionField,
  type WorkPriority,
  type WorkStatus,
  workKindQuestionIssue,
  workKindReferenceCheck,
  workStatusDismissed,
  workStatusDone,
  workStatusInProgress,
  workStatusMerged,
} from '@inzpro/domain/modules/work-items/work-item'
import { Array as Arr, Data, type DateTime, Effect, Option } from 'effect'

import type { AttachedSource, RecallPosition, WorkItem } from './WorkItem.js'
import { WorkChangeRefused, type WorkChangeRefusal } from './WorkItemErrors.js'
import { WorkItemEvent, type RecalledMaterial } from './WorkItemEvent.js'
import {
  acceptsSource,
  acceptsTarget,
  allowsManualTransition,
  allowsWorkTransfer,
  isActiveWork,
  isSettledByWorkflow,
  takesQuestionFix,
} from './WorkItemKinds.js'

export type ReplyOverride = { readonly sourceId: Uuid; readonly reply: EditorReply }

export type WorkItemCommand = Data.TaggedEnum<{
  Assign: { readonly assigneeId: Option.Option<UserId>; readonly canHandle: boolean }
  Prioritize: { readonly priority: WorkPriority }
  AddNote: { readonly note: string }
  ChangeStatus: {
    readonly status: Exclude<WorkStatus, 'merged'>
    readonly reply: Option.Option<EditorReply>
    readonly overrides: ReadonlyArray<ReplyOverride>
  }
  Settle: { readonly status: 'done' | 'dismissed'; readonly reason: Option.Option<string> }
  AttachSource: {
    readonly source: AttachedSource
    readonly pathId: Option.Option<QualificationPathId>
  }
  DetachSource: { readonly sourceId: Uuid }
  MoveSource: { readonly to: WorkItem; readonly sourceId: Uuid }
  Merge: { readonly to: WorkItem }
  AssessRecall: RecallPosition & {
    readonly recall: RecalledMaterial
    readonly assessment: Assessment
    readonly questionId: Option.Option<Uuid>
  }
  RecordRedaction: RedactionRecord
  RecordRestoration: RedactionRecord
  LinkFix: {
    readonly type: QuestionContentRevisionKind
    readonly questionId: Uuid
    readonly revisionId: Uuid
    readonly at: DateTime.Utc
  }
  PublishFix: { readonly revisionId: Uuid; readonly at: DateTime.Utc }
  LinkDevelopedQuestion: RecallPosition & {
    readonly type: QuestionContentRevisionKind
    readonly questionId: Uuid
  }
}>

type RedactionRecord = {
  readonly sourceId: Uuid
  readonly position: number
  readonly field: RedactionField
  readonly redactionId: Uuid
}

export const WorkItemCommand = Data.taggedEnum<WorkItemCommand>()

type Command<Tag extends WorkItemCommand['_tag']> = Extract<WorkItemCommand, { readonly _tag: Tag }>

const refuse = (reason: WorkChangeRefusal) => Effect.fail(new WorkChangeRefused({ reason }))

const attachedSource = (item: WorkItem, sourceId: Uuid) =>
  Effect.fromOption(Arr.findFirst(item.sources, source => source.id === sourceId)).pipe(
    Effect.catchTags({ NoSuchElementError: () => refuse('source_not_attached') }),
  )

const changeStatus = Effect.fnUntraced(function* (
  item: WorkItem,
  { status, reply, overrides }: Command<'ChangeStatus'>,
) {
  const closed = item.status === workStatusDone || item.status === workStatusDismissed
  const closing = status === workStatusDone || status === workStatusDismissed

  const closesPublishedCheck =
    item.kind === workKindReferenceCheck &&
    isActiveWork(item.status) &&
    status === workStatusDone &&
    item.hasPublishedFix

  if (status === item.status) {
    return yield* refuse('status_unchanged')
  }

  if (!closesPublishedCheck && !allowsManualTransition(item.kind, item.status, status)) {
    return yield* refuse('transition_not_allowed')
  }

  if (closed && status !== workStatusInProgress) {
    return yield* refuse('item_closed')
  }

  if (closed && item.kind === workKindQuestionIssue && item.hasActiveSuccessor) {
    return yield* refuse('replaced_by_newer_item')
  }

  if ((status === workStatusDismissed || closesPublishedCheck) && Option.isNone(reply)) {
    return yield* refuse('reply_required')
  }

  if (!closing && (Option.isSome(reply) || overrides.length > 0)) {
    return yield* refuse('reply_not_accepted')
  }

  if (overrides.some(override => !item.sources.some(source => source.id === override.sourceId))) {
    return yield* refuse('unknown_override_source')
  }

  if (new Set(overrides.map(override => override.sourceId)).size !== overrides.length) {
    return yield* refuse('repeated_override')
  }

  return [WorkItemEvent.StatusChanged({ itemId: item.id, status, reason: reply })]
})

const requireTransfer = Effect.fnUntraced(function* (
  from: WorkItem,
  to: WorkItem,
  sources: ReadonlyArray<AttachedSource>,
) {
  if (from.id === to.id) {
    return yield* refuse('same_item')
  }

  if (to.status === workStatusMerged) {
    return yield* refuse('item_merged')
  }

  if (!isActiveWork(from.status) || !isActiveWork(to.status)) {
    return yield* refuse('item_closed')
  }

  if (!allowsWorkTransfer(from.kind, to.kind)) {
    return yield* refuse('transition_not_allowed')
  }

  if (sources.some(source => !acceptsSource(to.kind, source.type))) {
    return yield* refuse('source_not_accepted')
  }
})

const hasTarget = (item: WorkItem, targetId: Uuid) =>
  item.targets.some(target => target.targetId === targetId)

const move = (from: WorkItem, to: WorkItem, source: AttachedSource) =>
  WorkItemEvent.SourceMoved({ itemId: from.id, toItemId: to.id, source })

const addedQuestion = (to: WorkItem, source: AttachedSource) =>
  Option.toArray(source.question)
    .filter(question => !hasTarget(to, question.targetId))
    .map(target => WorkItemEvent.TargetAdded({ itemId: to.id, target }))

const questionsOf = (item: WorkItem) => [
  ...item.targets,
  ...item.sources.flatMap(source => Option.toArray(source.question)),
]

const moveSource = Effect.fnUntraced(function* (
  item: WorkItem,
  { to, sourceId }: Command<'MoveSource'>,
) {
  const source = yield* attachedSource(item, sourceId)

  yield* requireTransfer(item, to, [source])

  return [move(item, to, source)]
})

const merge = Effect.fnUntraced(function* (item: WorkItem, { to }: Command<'Merge'>) {
  yield* requireTransfer(item, to, item.sources)

  if (item.targets.some(target => !acceptsTarget(to.kind, target.type))) {
    return yield* refuse('target_not_accepted')
  }

  const copied = item.targets
    .filter(target => !hasTarget(to, target.targetId))
    .map(target => WorkItemEvent.TargetAdded({ itemId: to.id, target }))

  return [
    ...item.sources.map(source => move(item, to, source)),
    ...copied,
    WorkItemEvent.Merged({ itemId: item.id, toItemId: to.id }),
  ]
})

type EmittedEvents = {
  readonly Assign: 'Assigned'
  readonly Prioritize: 'Prioritized'
  readonly AddNote: 'NoteAdded'
  readonly ChangeStatus: 'StatusChanged'
  readonly Settle: 'StatusChanged'
  readonly AttachSource: 'SourceAttached' | 'TargetAdded'
  readonly DetachSource: 'SourceDetached'
  readonly MoveSource: 'SourceMoved'
  readonly Merge: 'SourceMoved' | 'TargetAdded' | 'Merged'
  readonly AssessRecall: 'RecallAssessed'
  readonly RecordRedaction: 'TextRedacted'
  readonly RecordRestoration: 'TextRestored'
  readonly LinkFix: 'FixLinked'
  readonly PublishFix: 'FixPublished'
  readonly LinkDevelopedQuestion: 'QuestionDeveloped'
}

type Decision<Tag extends WorkItemCommand['_tag']> = Effect.Effect<
  ReadonlyArray<Extract<WorkItemEvent, { readonly _tag: EmittedEvents[Tag] }>>,
  WorkChangeRefused
>

type Deciders = {
  readonly [Tag in WorkItemCommand['_tag']]: (
    item: WorkItem,
    command: Command<Tag>,
  ) => Decision<Tag>
}

const deciders: Deciders = {
  Assign: Effect.fnUntraced(function* (item, { assigneeId, canHandle }) {
    if (Option.isSome(assigneeId) && !canHandle) {
      return yield* refuse('assignee_cannot_handle')
    }

    return [WorkItemEvent.Assigned({ itemId: item.id, assigneeId })]
  }),
  Prioritize: (item, { priority }) =>
    Effect.succeed([WorkItemEvent.Prioritized({ itemId: item.id, priority })]),
  AddNote: (item, { note }) => Effect.succeed([WorkItemEvent.NoteAdded({ itemId: item.id, note })]),
  ChangeStatus: changeStatus,
  Settle: Effect.fnUntraced(function* (item, { status, reason }) {
    if (!isSettledByWorkflow(item.kind)) {
      return yield* refuse('transition_not_allowed')
    }

    if (!isActiveWork(item.status)) {
      return yield* refuse('item_closed')
    }

    return [WorkItemEvent.StatusChanged({ itemId: item.id, status, reason })]
  }),
  AttachSource: Effect.fnUntraced(function* (item, { source, pathId }) {
    if (!isActiveWork(item.status)) {
      return yield* refuse('item_closed')
    }

    if (!acceptsSource(item.kind, source.type)) {
      return yield* refuse('source_not_accepted')
    }

    return [
      WorkItemEvent.SourceAttached({ itemId: item.id, source, pathId }),
      ...addedQuestion(item, source),
    ]
  }),
  DetachSource: Effect.fnUntraced(function* (item, { sourceId }) {
    yield* attachedSource(item, sourceId)

    if (!isActiveWork(item.status)) {
      return yield* refuse('item_closed')
    }

    return [WorkItemEvent.SourceDetached({ itemId: item.id, sourceId })]
  }),
  MoveSource: moveSource,
  Merge: merge,
  AssessRecall: Effect.fnUntraced(function* (item, { _tag, ...assessed }) {
    const source = yield* attachedSource(item, assessed.sourceId)

    if (source.type !== recalledQuestionSetSubmission) {
      return yield* refuse('source_not_accepted')
    }

    if ((assessed.assessment === assessmentDuplicate) !== Option.isSome(assessed.questionId)) {
      return yield* refuse('assessment_question_mismatch')
    }

    return [WorkItemEvent.RecallAssessed({ itemId: item.id, ...assessed })]
  }),
  RecordRedaction: Effect.fnUntraced(function* (item, { _tag, ...redacted }) {
    if (![...item.sources, ...item.unattached].some(source => source.id === redacted.sourceId)) {
      return yield* refuse('source_not_attached')
    }

    return [WorkItemEvent.TextRedacted({ itemId: item.id, ...redacted })]
  }),
  RecordRestoration: (item, { _tag, ...restored }) =>
    Effect.succeed([WorkItemEvent.TextRestored({ itemId: item.id, ...restored })]),
  LinkFix: Effect.fnUntraced(function* (item, { type, questionId, revisionId, at }) {
    const concerned = questionsOf(item).some(
      question => question.type === type && question.targetId === questionId,
    )

    if (!takesQuestionFix(item.kind) || !concerned) {
      return yield* refuse('fix_not_accepted')
    }

    if (!isActiveWork(item.status)) {
      return yield* refuse('item_closed')
    }

    return [WorkItemEvent.FixLinked({ itemId: item.id, type, revisionId, at })]
  }),
  PublishFix: (item, { revisionId, at }) =>
    Effect.succeed(
      isActiveWork(item.status)
        ? [WorkItemEvent.FixPublished({ itemId: item.id, revisionId, at })]
        : [],
    ),
  LinkDevelopedQuestion: Effect.fnUntraced(function* (item, { _tag, ...developed }) {
    const isCandidate = item.candidates.some(
      candidate =>
        candidate.sourceId === developed.sourceId && candidate.position === developed.position,
    )

    if (!isActiveWork(item.status)) {
      return yield* refuse('item_closed')
    }

    if (!isCandidate) {
      return yield* refuse('not_a_candidate')
    }

    return [WorkItemEvent.QuestionDeveloped({ itemId: item.id, ...developed })]
  }),
}

export const decide = Effect.fn('EditorialWork.WorkItemDecider.decide')(<
  Tag extends WorkItemCommand['_tag'],
>(
  item: WorkItem,
  command: Command<Tag> & { readonly _tag: Tag },
): Decision<Tag> => {
  if (item.status === workStatusMerged) {
    return refuse('item_merged')
  }

  const decider: Deciders[Tag] = deciders[command._tag]

  return decider(item, command)
})

const withoutSource = (item: WorkItem, sourceId: Uuid): WorkItem => ({
  ...item,
  sources: item.sources.filter(source => source.id !== sourceId),
  candidates: item.candidates.filter(candidate => candidate.sourceId !== sourceId),
})

const unchanged = (item: WorkItem) => () => item

export const evolve = (item: WorkItem, event: WorkItemEvent): WorkItem => {
  if (WorkItemEvent.$is('SourceMoved')(event) && event.toItemId === item.id) {
    return { ...item, sources: [...item.sources, event.source] }
  }

  if (event.itemId !== item.id) {
    return item
  }

  return WorkItemEvent.$match(event, {
    Assigned: ({ assigneeId }) => ({ ...item, assigneeId }),
    Prioritized: ({ priority }) => ({ ...item, priority }),
    StatusChanged: ({ status }) => ({ ...item, status }),
    SourceAttached: ({ source }) => ({ ...item, sources: [...item.sources, source] }),
    SourceDetached: ({ sourceId }) => ({
      ...withoutSource(item, sourceId),
      unattached: [...item.unattached, ...item.sources.filter(source => source.id === sourceId)],
    }),
    SourceMoved: ({ source }) => withoutSource(item, source.id),
    Merged: (): WorkItem => ({ ...item, status: workStatusMerged }),
    TargetAdded: ({ target }) => ({ ...item, targets: [...item.targets, target] }),
    RecallAssessed: ({ sourceId, position, assessment }) => ({
      ...item,
      candidates: [
        ...item.candidates.filter(
          candidate => candidate.sourceId !== sourceId || candidate.position !== position,
        ),
        ...(assessment === assessmentCandidate ? [{ sourceId, position }] : []),
      ],
    }),
    FixPublished: () => ({ ...item, hasPublishedFix: true }),
    NoteAdded: unchanged(item),
    TextRedacted: unchanged(item),
    TextRestored: unchanged(item),
    FixLinked: unchanged(item),
    QuestionDeveloped: unchanged(item),
  })
}
