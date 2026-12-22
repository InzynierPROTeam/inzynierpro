import type { Uuid } from '@inzpro/domain/common/id'
import { hasPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type workOperations,
  assignWorkOperation,
  prioritizeWorkOperation,
  noteWorkOperation,
  changeWorkStatusOperation,
  createTaskOperation,
  mergeWorkOperation,
  moveSourceOperation,
  detachSourceOperation,
  assessRecallOperation,
  redactFieldOperation,
  restoreFieldOperation,
} from '@inzpro/domain/modules/staff/staff-activity'
import {
  type EditorReply,
  inReviewSubmission,
  receivedSubmission,
  recalledQuestionSetSubmission,
  redactedSubmissionText,
} from '@inzpro/domain/modules/submissions/submission'
import {
  type WorkItemId,
  type WorkPriority,
  assessmentDuplicate,
  workKindQuestionIssue,
  workStatusDismissed,
  workStatusDone,
  workStatusInProgress,
  workStatusMerged,
  workKindTask,
  workKindReferenceCheck,
} from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option, DateTime, Duration } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { requirePermission } from '~backend/modules/staff/application/StaffAccessPolicy.js'
import { StaffAccountService } from '~backend/modules/staff/application/StaffAccountService.js'
import { StaffActivityService } from '~backend/modules/staff/application/StaffActivityService.js'
import { StaffReader } from '~backend/modules/staff/application/StaffReader.js'
import { RedactionService } from '~backend/modules/submissions/application/RedactionService.js'
import { SubmissionStatusService } from '~backend/modules/submissions/application/SubmissionStatusService.js'
import type { SubmissionField } from '~backend/modules/submissions/domain/RedactionModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { InvalidWorkChange } from '../domain/Errors.js'
import {
  allowsManualTransition,
  allowsWorkTransfer,
  isActiveWork,
  replyClosing,
  replyIfAttachedClosing,
  workKinds,
} from '../domain/WorkItemRules.js'
import { PurgeQueue } from './RedactionQueue.js'
import { WorkRepository, type LockedItem, type Task, type Evaluation } from './WorkRepository.js'

const authorize = Effect.fn('WorkItems.authorize')(function* (actor: UserId) {
  const staffAccountService = yield* StaffAccountService

  yield* staffAccountService.lockManagement
  yield* requirePermission(actor, workItemsHandlePermission)
})

const lock = Effect.fn('WorkItems.lock')(function* (id: WorkItemId) {
  const workRepository = yield* WorkRepository
  const item = yield* workRepository.lock(id)

  if (Option.isNone(item) || item.value.status === workStatusMerged) {
    return yield* new InvalidWorkChange()
  }

  return item.value
})

const edit = <E, R>(
  actor: UserId,
  id: WorkItemId,
  activity: (typeof workOperations)[number],
  operation: (
    workRepository: typeof WorkRepository.Service,
    item: LockedItem,
  ) => Effect.Effect<void, E, R>,
) =>
  Transaction.use(tx =>
    tx.run(
      Effect.gen(function* () {
        const staffActivityService = yield* StaffActivityService

        yield* authorize(actor)
        yield* WorkRepository.use(repo => repo.lockIdentities(id))
        const item = yield* lock(id)
        yield* operation(yield* WorkRepository, item)
        yield* staffActivityService.record({ actorId: actor, operation: activity, resourceId: id })

        return { id }
      }),
    ),
  )

export const assignWork = Effect.fn('WorkItems.assignWork')(
  (actor: UserId, id: WorkItemId, assigneeId: Option.Option<UserId>) =>
    edit(actor, id, assignWorkOperation, workRepository =>
      Effect.gen(function* () {
        if (
          Option.isSome(assigneeId) &&
          !hasPermission(
            yield* StaffReader.use(reader => reader.accessOf(assigneeId.value)),
            workItemsHandlePermission,
          )
        ) {
          return yield* new InvalidWorkChange()
        }

        yield* workRepository.assign(id, assigneeId)
        yield* workRepository.record(Option.some(actor), id, { kind: 'assignment', assigneeId })
      }),
    ),
)

export const prioritizeWork = Effect.fn('WorkItems.prioritizeWork')(
  (actor: UserId, id: WorkItemId, { priority }: { priority: WorkPriority }) =>
    edit(actor, id, prioritizeWorkOperation, workRepository =>
      Effect.gen(function* () {
        yield* workRepository.prioritize(id, priority)
        yield* workRepository.record(Option.some(actor), id, { kind: 'priority', value: priority })
      }),
    ),
)

export const noteWork = Effect.fn('WorkItems.noteWork')(
  (actor: UserId, id: WorkItemId, { note }: { note: string }) =>
    edit(actor, id, noteWorkOperation, workRepository =>
      workRepository.record(Option.some(actor), id, { kind: 'note', value: note }),
    ),
)

type Transition = {
  status: 'in_progress' | 'open' | 'dismissed' | 'done'
  reply: Option.Option<EditorReply>
  overrides: ReadonlyArray<{ sourceId: Uuid; reply: EditorReply }>
}

const submissionStatus = {
  open: 'received',
  in_progress: 'in_review',
  dismissed: 'rejected',
  done: 'resolved',
} as const

export const changeWorkStatus = Effect.fn('WorkItems.changeWorkStatus')(
  (actor: UserId, id: WorkItemId, { status, reply, overrides }: Transition) =>
    edit(actor, id, changeWorkStatusOperation, (workRepository, item) =>
      Effect.gen(function* () {
        const submissionStatusService = yield* SubmissionStatusService

        const closed = item.status === workStatusDone || item.status === workStatusDismissed
        const closing = status === workStatusDone || status === workStatusDismissed

        const closingEffect = workKinds[item.kind].closing

        const closingReferenceFix =
          item.kind === workKindReferenceCheck &&
          isActiveWork(item.status) &&
          status === workStatusDone &&
          Option.isSome(item.resolvingRevisionId)

        if (
          (!closingReferenceFix && !allowsManualTransition(item.kind, item.status, status)) ||
          status === item.status ||
          (closed && status !== workStatusInProgress) ||
          (closed &&
            item.kind === workKindQuestionIssue &&
            (yield* workRepository.hasActiveSuccessor(id))) ||
          (status === workStatusDismissed && Option.isNone(reply)) ||
          (!closing && (Option.isSome(reply) || overrides.length)) ||
          overrides.some(
            override => !item.sources.some(source => source.id === override.sourceId),
          ) ||
          new Set(overrides.map(override => override.sourceId)).size !== overrides.length
        ) {
          return yield* new InvalidWorkChange()
        }

        if (
          !closing ||
          closingEffect === replyClosing ||
          (closingEffect === replyIfAttachedClosing && item.sources.length > 0)
        ) {
          for (const source of item.sources) {
            const override = overrides.find(entry => entry.sourceId === source.id)
            yield* submissionStatusService.changeSubmissionStatus(
              source,
              submissionStatus[status],
              override ? Option.some(override.reply) : reply,
            )
          }
        }

        yield* workRepository.transition(id, status)
        yield* workRepository.record(Option.some(actor), id, { kind: 'status', value: status })
      }),
    ),
)

export const createTask = Effect.fn('WorkItems.createTask')((actor: UserId, task: Task) =>
  Transaction.use(tx =>
    tx.run(
      Effect.gen(function* () {
        const staffActivityService = yield* StaffActivityService

        yield* authorize(actor)

        const workRepository = yield* WorkRepository
        const id = yield* workRepository.create({ ...task, kind: workKindTask })

        for (const target of task.targets) {
          if (
            !workKinds.task.targets.includes(target.type) ||
            !(yield* workRepository.target(id, target.type, target.targetId))
          ) {
            return yield* new InvalidWorkChange()
          }
        }

        yield* workRepository.record(Option.some(actor), id, { kind: 'status', value: 'open' })
        yield* staffActivityService.record({
          actorId: actor,
          operation: createTaskOperation,
          resourceId: id,
        })

        return { id }
      }),
    ),
  ),
)

const transfer = Effect.fn('WorkItems.transfer')(function* (
  actor: UserId,
  from: LockedItem,
  targetId: WorkItemId,
  sourceId: Option.Option<Uuid>,
) {
  const submissionStatusService = yield* SubmissionStatusService

  const redactionService = yield* RedactionService

  if (from.id === targetId || !isActiveWork(from.status)) {
    return yield* new InvalidWorkChange()
  }

  const to = yield* lock(targetId)

  if (
    !isActiveWork(to.status) ||
    !allowsWorkTransfer(from.kind, to.kind) ||
    (Option.isNone(sourceId) &&
      from.targetTypes.some(target => !workKinds[to.kind].targets.some(type => type === target)))
  ) {
    return yield* new InvalidWorkChange()
  }

  const workRepository = yield* WorkRepository

  const sources = Option.isSome(sourceId)
    ? from.sources.filter(source => source.id === sourceId.value)
    : from.sources

  if (Option.isSome(sourceId) && !sources.length) {
    return yield* new InvalidWorkChange()
  }

  for (const source of sources) {
    if (!workKinds[to.kind].sources.some(type => type === source.type)) {
      return yield* new InvalidWorkChange()
    }

    yield* workRepository.move(from.id, targetId, source)

    if (Option.isSome(sourceId)) {
      yield* redactionService.transfer(from.id, targetId, source)
    }

    yield* submissionStatusService.changeSubmissionStatus(
      source,
      to.status === workStatusInProgress ? inReviewSubmission : receivedSubmission,
      Option.none(),
    )
    yield* workRepository.record(Option.some(actor), from.id, {
      kind: 'moved',
      sourceId: source.id,
      relatedId: targetId,
      value: 'out',
    })
    yield* workRepository.record(Option.some(actor), targetId, {
      kind: 'moved',
      sourceId: source.id,
      relatedId: from.id,
      value: 'in',
    })
  }

  if (Option.isNone(sourceId)) {
    yield* redactionService.transferAll(from.id, targetId)
    yield* workRepository.merge(from.id, targetId, workStatusMerged)
    yield* workRepository.record(Option.some(actor), from.id, {
      kind: 'merged',
      relatedId: targetId,
      value: 'out',
    })
    yield* workRepository.record(Option.some(actor), targetId, {
      kind: 'merged',
      relatedId: from.id,
      value: 'in',
    })
  }
})

export const mergeWork = Effect.fn('WorkItems.mergeWork')(
  (actor: UserId, id: WorkItemId, { targetId }: { targetId: WorkItemId }) =>
    edit(actor, id, mergeWorkOperation, (_, item) =>
      transfer(actor, item, targetId, Option.none()),
    ),
)

export const moveSource = Effect.fn('WorkItems.moveSource')(
  (
    actor: UserId,
    id: WorkItemId,
    { targetId, sourceId }: { targetId: WorkItemId; sourceId: Uuid },
  ) =>
    edit(actor, id, moveSourceOperation, (_, item) =>
      transfer(actor, item, targetId, Option.some(sourceId)),
    ),
)

export const detachSource = Effect.fn('WorkItems.detachSource')(
  (actor: UserId, id: WorkItemId, { sourceId, reply }: { sourceId: Uuid; reply: EditorReply }) =>
    edit(actor, id, detachSourceOperation, (workRepository, item) =>
      Effect.gen(function* () {
        const submissionStatusService = yield* SubmissionStatusService

        const source = item.sources.find(s => s.id === sourceId)

        if (!source || !isActiveWork(item.status)) {
          return yield* new InvalidWorkChange()
        }

        yield* submissionStatusService.changeSubmissionStatus(
          source,
          'rejected',
          Option.some(reply),
        )
        yield* workRepository.detach(id, source)
        yield* workRepository.record(Option.some(actor), id, { kind: 'detached', sourceId })
      }),
    ),
)

export const assessRecall = Effect.fn('WorkItems.assessRecall')(
  (actor: UserId, id: WorkItemId, evaluation: Evaluation) =>
    edit(actor, id, assessRecallOperation, (workRepository, item) =>
      Effect.gen(function* () {
        const { sourceId, position, assessment, questionId } = evaluation

        if (
          !item.sources.some(s => s.type === recalledQuestionSetSubmission && s.id === sourceId) ||
          (assessment === assessmentDuplicate) !== Option.isSome(questionId) ||
          !(yield* workRepository.assess(evaluation))
        ) {
          return yield* new InvalidWorkChange()
        }

        yield* workRepository.record(Option.some(actor), id, {
          kind: 'assessment',
          sourceId,
          position,
          value: assessment,
          questionId,
        })
      }),
    ),
)

const retention = Duration.days(30)

export const redactField = Effect.fn('WorkItems.redactField')(
  (actor: UserId, id: WorkItemId, input: SubmissionField) =>
    edit(actor, id, redactFieldOperation, (workRepository, item) =>
      Effect.gen(function* () {
        const redactionService = yield* RedactionService

        const source = item.sources.find(s => s.id === input.sourceId)

        if (!source) {
          return yield* new InvalidWorkChange()
        }

        const expiry = DateTime.addDuration(yield* DateTime.now, retention)

        const result = yield* redactionService.redact(
          actor,
          id,
          source,
          input,
          expiry,
          redactedSubmissionText,
        )

        if (Option.isNone(result)) {
          return yield* new InvalidWorkChange()
        }

        const redactionId = result.value
        yield* PurgeQueue.use(q =>
          q.offer({ id: redactionId }, { id: 'work-redaction-' + redactionId, delay: retention }),
        ).pipe(Effect.mapError(cause => new InfrastructureError({ service: 'WorkItems', cause })))
        yield* workRepository.record(Option.some(actor), id, {
          kind: 'redaction',
          sourceId: input.sourceId,
          position: input.position,
          value: input.field,
          relatedId: redactionId,
        })
      }),
    ),
)

export const restoreField = Effect.fn('WorkItems.restoreField')(
  (actor: UserId, id: WorkItemId, { redactionId }: { redactionId: Uuid }) =>
    edit(actor, id, restoreFieldOperation, workRepository =>
      Effect.gen(function* () {
        const redactionService = yield* RedactionService

        const now = yield* DateTime.now
        const result = yield* redactionService.restore(id, redactionId, now)

        if (Option.isNone(result)) {
          return yield* new InvalidWorkChange()
        }

        const { sourceId, field, position } = result.value
        yield* workRepository.record(Option.some(actor), id, {
          kind: 'restored',
          sourceId,
          position,
          value: field,
          relatedId: redactionId,
        })
      }),
    ),
)
