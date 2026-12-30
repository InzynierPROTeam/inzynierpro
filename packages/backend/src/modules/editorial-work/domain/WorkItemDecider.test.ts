import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { RecalledQuestionPosition } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { EditorReply } from '@inzpro/domain/modules/submissions/submission'
import { workStatusValues } from '@inzpro/domain/modules/work-items/work-item'
import { DateTime, Effect, Option } from 'effect'

import { recalledMaterial } from '../testing/WorkItemSamples.js'
import {
  appSource,
  idOf,
  itemIdOf,
  itemOf,
  question,
  recallSource,
  reportSource,
} from '../testing/WorkItemSamples.js'
import type { WorkItem } from './WorkItem.js'
import * as WorkItemDecider from './WorkItemDecider.js'
import { WorkItemCommand } from './WorkItemDecider.js'
import { WorkChangeRefused, type WorkChangeRefusal } from './WorkItemErrors.js'
import { WorkItemEvent } from './WorkItemEvent.js'

const at = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')
const reply = Option.some(EditorReply.make('Poprawione.'))
const position = RecalledQuestionPosition.make(1)

const changeTo = (
  status: 'open' | 'in_progress' | 'done' | 'dismissed',
  answer: Option.Option<EditorReply> = Option.none(),
  overrides: ReadonlyArray<WorkItemDecider.ReplyOverride> = [],
) => WorkItemCommand.ChangeStatus({ status, reply: answer, overrides })

const expectRefusal = <Tag extends WorkItemCommand['_tag']>(
  item: WorkItem,
  command: Extract<WorkItemCommand, { readonly _tag: Tag }> & { readonly _tag: Tag },
  reason: WorkChangeRefusal,
) =>
  Effect.gen(function* () {
    const decision: Effect.Effect<
      ReadonlyArray<WorkItemEvent>,
      WorkChangeRefused
    > = WorkItemDecider.decide<Tag>(item, command)

    const failure = yield* Effect.flip(decision)

    expect(failure).toEqual(new WorkChangeRefused({ reason }))
  })

const reported = itemOf({ sources: [reportSource] })
const target = itemOf({ id: itemIdOf(2) })
const linked = itemOf({ targets: [question] })

const fix = WorkItemCommand.LinkFix({
  type: question.type,
  questionId: question.targetId,
  revisionId: idOf(60),
  at,
})

const redaction = {
  sourceId: reportSource.id,
  position: 0,
  field: 'comment',
  redactionId: idOf(61),
} as const

describe('WorkItemDecider', () => {
  it.effect('refuses any change of a merged item and records the others', () =>
    Effect.gen(function* () {
      const note = WorkItemCommand.AddNote({ note: 'Sprawdzić.' })
      const priority = WorkItemCommand.Prioritize({ priority: 'high' })

      yield* expectRefusal(itemOf({ status: 'merged' }), note, 'item_merged')
      expect(yield* WorkItemDecider.decide(itemOf(), note)).toEqual([
        WorkItemEvent.NoteAdded({ itemId: itemIdOf(1), note: 'Sprawdzić.' }),
      ])
      expect(yield* WorkItemDecider.decide(itemOf(), priority)).toEqual([
        WorkItemEvent.Prioritized({ itemId: itemIdOf(1), priority: 'high' }),
      ])
    }),
  )

  it.effect('assigns a person who can handle work, or nobody', () =>
    Effect.gen(function* () {
      const assigneeId = Option.some(UserId.make(idOf(70)))

      expect(
        yield* WorkItemDecider.decide(
          itemOf(),
          WorkItemCommand.Assign({ assigneeId, canHandle: true }),
        ),
      ).toEqual([WorkItemEvent.Assigned({ itemId: itemIdOf(1), assigneeId })])

      yield* expectRefusal(
        itemOf(),
        WorkItemCommand.Assign({ assigneeId, canHandle: false }),
        'assignee_cannot_handle',
      )
    }),
  )

  it.effect.each([
    { from: 'open', to: 'open', reason: 'status_unchanged' },
    { from: 'done', to: 'dismissed', reason: 'item_closed' },
    { from: 'dismissed', to: 'open', reason: 'item_closed' },
    { from: 'open', to: 'dismissed', reason: 'reply_required' },
  ] as const)('refuses going from $from to $to', ({ from, to, reason }) =>
    expectRefusal(itemOf({ status: from }), changeTo(to), reason),
  )

  it.effect.each(['done', 'dismissed'] as const)('reopens a %s item into progress', status =>
    Effect.gen(function* () {
      expect(yield* WorkItemDecider.decide(itemOf({ status }), changeTo('in_progress'))).toEqual([
        WorkItemEvent.StatusChanged({
          itemId: itemIdOf(1),
          status: 'in_progress',
          reason: Option.none(),
        }),
      ])

      yield* expectRefusal(
        itemOf({ status, hasActiveSuccessor: true }),
        changeTo('in_progress'),
        'replaced_by_newer_item',
      )
    }),
  )

  it.effect('takes a reply and overrides only when closing, once for each attached source', () =>
    Effect.gen(function* () {
      const override = { sourceId: reportSource.id, reply: EditorReply.make('Inna.') }

      yield* WorkItemDecider.decide(reported, changeTo('done', reply, [override]))
      yield* expectRefusal(reported, changeTo('in_progress', reply), 'reply_not_accepted')
      yield* expectRefusal(
        reported,
        changeTo('in_progress', Option.none(), [override]),
        'reply_not_accepted',
      )
      yield* expectRefusal(itemOf(), changeTo('done', reply, [override]), 'unknown_override_source')
      yield* expectRefusal(
        reported,
        changeTo('done', reply, [override, override]),
        'repeated_override',
      )
    }),
  )

  it.effect('closes a reference check by hand only once its fix is published', () =>
    Effect.gen(function* () {
      const check = itemOf({ kind: 'reference_check' })
      const fixed = { ...check, hasPublishedFix: true }

      yield* expectRefusal(check, changeTo('done', reply), 'transition_not_allowed')
      yield* expectRefusal(fixed, changeTo('done'), 'reply_required')
      expect(yield* WorkItemDecider.decide(fixed, changeTo('done', reply))).toEqual([
        WorkItemEvent.StatusChanged({ itemId: itemIdOf(1), status: 'done', reason: reply }),
      ])
    }),
  )

  it.effect.each(['done', 'dismissed'] as const)(
    'keeps the reply of closing as %s as the reason, also with no submission to answer',
    status =>
      Effect.gen(function* () {
        expect(
          yield* WorkItemDecider.decide(itemOf({ kind: 'task' }), changeTo(status, reply)),
        ).toEqual([WorkItemEvent.StatusChanged({ itemId: itemIdOf(1), status, reason: reply })])
      }),
  )

  it.effect('lets only a workflow settle the work that has one', () =>
    Effect.gen(function* () {
      const reason = Option.some('Bez wpływu.')
      const settle = WorkItemCommand.Settle({ status: 'done', reason })

      expect(yield* WorkItemDecider.decide(itemOf({ kind: 'edition_review' }), settle)).toEqual([
        WorkItemEvent.StatusChanged({ itemId: itemIdOf(1), status: 'done', reason }),
      ])

      yield* expectRefusal(itemOf(), settle, 'transition_not_allowed')
      yield* expectRefusal(
        itemOf({ kind: 'edition_review', status: 'done' }),
        settle,
        'item_closed',
      )
    }),
  )

  it.effect('attaches a source of an accepted type and adds its question once', () =>
    Effect.gen(function* () {
      const attach = WorkItemCommand.AttachSource({
        source: reportSource,
        pathId: Option.none(),
      })

      const attached = WorkItemEvent.SourceAttached({
        itemId: itemIdOf(1),
        source: reportSource,
        pathId: Option.none(),
      })

      expect(yield* WorkItemDecider.decide(itemOf(), attach)).toEqual([
        attached,
        WorkItemEvent.TargetAdded({ itemId: itemIdOf(1), target: question }),
      ])
      expect(yield* WorkItemDecider.decide(linked, attach)).toEqual([attached])

      yield* expectRefusal(itemOf({ status: 'done' }), attach, 'item_closed')
      yield* expectRefusal(itemOf({ kind: 'app_issue' }), attach, 'source_not_accepted')
    }),
  )

  it.effect('detaches only an attached source of active work', () =>
    Effect.gen(function* () {
      const detach = WorkItemCommand.DetachSource({ sourceId: reportSource.id })

      expect(yield* WorkItemDecider.decide(reported, detach)).toEqual([
        WorkItemEvent.SourceDetached({ itemId: itemIdOf(1), sourceId: reportSource.id }),
      ])

      yield* expectRefusal(itemOf(), detach, 'source_not_attached')
      yield* expectRefusal({ ...reported, status: 'done' }, detach, 'item_closed')
    }),
  )

  it.effect('moves a source, without retargeting, to other active work that accepts it', () =>
    Effect.gen(function* () {
      const move = (to: WorkItem) => WorkItemCommand.MoveSource({ to, sourceId: reportSource.id })

      expect(yield* WorkItemDecider.decide(reported, move(target))).toEqual([
        WorkItemEvent.SourceMoved({
          itemId: itemIdOf(1),
          toItemId: target.id,
          source: reportSource,
        }),
      ])

      yield* expectRefusal(reported, move(reported), 'same_item')
      yield* expectRefusal(reported, move({ ...target, status: 'merged' }), 'item_merged')
      yield* expectRefusal(reported, move({ ...target, status: 'done' }), 'item_closed')
      yield* expectRefusal({ ...reported, status: 'done' }, move(target), 'item_closed')
      yield* expectRefusal(
        reported,
        move({ ...target, kind: 'reference_check' }),
        'transition_not_allowed',
      )
      yield* expectRefusal(reported, move({ ...target, kind: 'app_issue' }), 'source_not_accepted')
    }),
  )

  it.effect('merges the sources and the missing targets into the other item', () =>
    Effect.gen(function* () {
      const item = itemOf({ sources: [reportSource], targets: [question] })
      const events = yield* WorkItemDecider.decide(item, WorkItemCommand.Merge({ to: target }))

      expect(events).toEqual([
        WorkItemEvent.SourceMoved({
          itemId: item.id,
          toItemId: target.id,
          source: reportSource,
        }),
        WorkItemEvent.TargetAdded({ itemId: target.id, target: question }),
        WorkItemEvent.Merged({ itemId: item.id, toItemId: target.id }),
      ])

      const merged = events.reduce(WorkItemDecider.evolve, item)
      const receiving = events.reduce(WorkItemDecider.evolve, target)

      expect([merged.status, merged.sources]).toEqual(['merged', []])
      expect([receiving.sources, receiving.targets]).toEqual([[reportSource], [question]])

      yield* expectRefusal(
        linked,
        WorkItemCommand.Merge({ to: { ...target, kind: 'app_issue' } }),
        'target_not_accepted',
      )
    }),
  )

  it.effect('assesses only a recalled question, naming a question only for a duplicate', () =>
    Effect.gen(function* () {
      const recall = itemOf({ kind: 'recalled_questions', sources: [recallSource, appSource] })

      const assess = (
        sourceId: typeof recallSource.id,
        assessment: 'duplicate' | 'candidate',
        questionId: Option.Option<typeof recallSource.id>,
      ) =>
        WorkItemCommand.AssessRecall({
          recall: recalledMaterial,
          sourceId,
          position,
          assessment,
          questionId,
        })

      const candidate = assess(recallSource.id, 'candidate', Option.none())
      const events = yield* WorkItemDecider.decide(recall, candidate)
      const assessed = events.reduce(WorkItemDecider.evolve, recall)

      expect(assessed.candidates).toEqual([{ sourceId: recallSource.id, position }])

      const rejected = yield* WorkItemDecider.decide(
        assessed,
        assess(recallSource.id, 'duplicate', Option.some(idOf(62))),
      )

      expect(rejected.reduce(WorkItemDecider.evolve, assessed).candidates).toEqual([])

      yield* expectRefusal(
        recall,
        assess(appSource.id, 'candidate', Option.none()),
        'source_not_accepted',
      )
      yield* expectRefusal(
        recall,
        assess(idOf(99), 'candidate', Option.none()),
        'source_not_attached',
      )
      yield* expectRefusal(
        recall,
        assess(recallSource.id, 'duplicate', Option.none()),
        'assessment_question_mismatch',
      )
      yield* expectRefusal(
        recall,
        assess(recallSource.id, 'candidate', Option.some(idOf(62))),
        'assessment_question_mismatch',
      )
    }),
  )

  it.effect('records redactions of attached sources and their restorations', () =>
    Effect.gen(function* () {
      const record = { itemId: itemIdOf(1), ...redaction }

      expect(
        yield* WorkItemDecider.decide(reported, WorkItemCommand.RecordRedaction(redaction)),
      ).toEqual([WorkItemEvent.TextRedacted(record)])
      expect(
        yield* WorkItemDecider.decide(itemOf(), WorkItemCommand.RecordRestoration(redaction)),
      ).toEqual([WorkItemEvent.TextRestored(record)])

      yield* expectRefusal(
        itemOf(),
        WorkItemCommand.RecordRedaction(redaction),
        'source_not_attached',
      )
    }),
  )

  it.effect('shows a detached source for redaction without treating it as attached', () =>
    Effect.gen(function* () {
      const after = WorkItemDecider.evolve(
        reported,
        WorkItemEvent.SourceDetached({ itemId: itemIdOf(1), sourceId: reportSource.id }),
      )

      expect(after).toMatchObject({ sources: [], unattached: [reportSource] })
      expect(
        yield* WorkItemDecider.decide(
          { ...after, status: 'done' },
          WorkItemCommand.RecordRedaction(redaction),
        ),
      ).toEqual([WorkItemEvent.TextRedacted({ itemId: itemIdOf(1), ...redaction })])

      yield* expectRefusal(
        after,
        WorkItemCommand.MoveSource({ to: target, sourceId: reportSource.id }),
        'source_not_attached',
      )
      yield* expectRefusal(
        after,
        WorkItemCommand.DetachSource({ sourceId: reportSource.id }),
        'source_not_attached',
      )
    }),
  )

  it.effect('links a fix of a targeted question to active question work', () =>
    Effect.gen(function* () {
      expect(yield* WorkItemDecider.decide(linked, fix)).toEqual([
        WorkItemEvent.FixLinked({
          itemId: itemIdOf(1),
          type: question.type,
          revisionId: idOf(60),
          at,
        }),
      ])

      expect(yield* WorkItemDecider.decide(reported, fix)).toEqual([
        WorkItemEvent.FixLinked({
          itemId: reported.id,
          type: question.type,
          revisionId: idOf(60),
          at,
        }),
      ])

      expect(yield* WorkItemDecider.decide({ ...linked, kind: 'task' }, fix)).toHaveLength(1)
      yield* expectRefusal(itemOf(), fix, 'fix_not_accepted')
      yield* expectRefusal(itemOf({ kind: 'task' }), fix, 'fix_not_accepted')
      yield* expectRefusal({ ...linked, kind: 'app_issue' }, fix, 'fix_not_accepted')
      yield* expectRefusal({ ...linked, status: 'done' }, fix, 'item_closed')
    }),
  )

  it.effect.each(workStatusValues.filter(status => status !== 'merged'))(
    'publishes a fix of a %s item only while it is active',
    status =>
      Effect.gen(function* () {
        const events = yield* WorkItemDecider.decide(
          itemOf({ status }),
          WorkItemCommand.PublishFix({ revisionId: idOf(60), at }),
        )

        expect(events.length).toBe(status === 'open' || status === 'in_progress' ? 1 : 0)
        expect(events.reduce(WorkItemDecider.evolve, itemOf({ status })).hasPublishedFix).toBe(
          events.length === 1,
        )
      }),
  )

  it.effect('links a question developed from a candidate of active work', () =>
    Effect.gen(function* () {
      const recall = itemOf({
        kind: 'recalled_questions',
        candidates: [{ sourceId: recallSource.id, position }],
      })

      const developed = {
        sourceId: recallSource.id,
        position,
        type: 'oral_question',
        questionId: idOf(62),
      } as const

      const link = WorkItemCommand.LinkDevelopedQuestion(developed)

      expect(yield* WorkItemDecider.decide(recall, link)).toEqual([
        WorkItemEvent.QuestionDeveloped({ itemId: itemIdOf(1), ...developed }),
      ])

      yield* expectRefusal({ ...recall, candidates: [] }, link, 'not_a_candidate')
      yield* expectRefusal({ ...recall, status: 'done' }, link, 'item_closed')
    }),
  )
})
