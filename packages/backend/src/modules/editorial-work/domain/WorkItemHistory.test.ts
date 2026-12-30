import { describe, expect, it } from '@effect/vitest'
import { RecalledQuestionPosition } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { DateTime, Option } from 'effect'

import { recalledMaterial } from '../testing/WorkItemSamples.js'
import { idOf, itemIdOf, reportSource } from '../testing/WorkItemSamples.js'
import { WorkItemEvent } from './WorkItemEvent.js'
import { historyOf, historyOfBuild } from './WorkItemHistory.js'

const itemId = itemIdOf(1)
const toItemId = itemIdOf(2)
const at = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')
const position = RecalledQuestionPosition.make(2)

const redacted = {
  itemId,
  sourceId: idOf(3),
  position: 2,
  field: 'note',
  redactionId: idOf(4),
} as const

const summaryOf = (event: WorkItemEvent) =>
  historyOf(event).map(entry => [
    entry.itemId,
    entry.kind,
    Option.getOrNull(entry.value),
    Option.getOrNull(entry.sourceId),
    Option.getOrNull(entry.relatedId),
    Option.getOrNull(entry.position),
    Option.getOrNull(entry.assigneeId),
  ])

describe('WorkItemHistory', () => {
  it.each([
    [
      WorkItemEvent.Assigned({ itemId, assigneeId: Option.none() }),
      [[itemId, 'assignment', null, null, null, null, null]],
    ],
    [
      WorkItemEvent.Prioritized({ itemId, priority: 'high' }),
      [[itemId, 'priority', 'high', null, null, null, null]],
    ],
    [
      WorkItemEvent.NoteAdded({ itemId, note: 'Sprawdzić.' }),
      [[itemId, 'note', 'Sprawdzić.', null, null, null, null]],
    ],
    [
      WorkItemEvent.StatusChanged({ itemId, status: 'done', reason: Option.none() }),
      [[itemId, 'status', 'done', null, null, null, null]],
    ],
    [
      WorkItemEvent.SourceAttached({ itemId, source: reportSource, pathId: Option.none() }),
      [[itemId, 'attached', 'question_report', reportSource.id, null, null, null]],
    ],
    [
      WorkItemEvent.SourceDetached({ itemId, sourceId: reportSource.id }),
      [[itemId, 'detached', null, reportSource.id, null, null, null]],
    ],
    [
      WorkItemEvent.SourceMoved({ itemId, toItemId, source: reportSource }),
      [
        [itemId, 'moved', 'out', reportSource.id, toItemId, null, null],
        [toItemId, 'moved', 'in', reportSource.id, itemId, null, null],
      ],
    ],
    [
      WorkItemEvent.Merged({ itemId, toItemId }),
      [
        [itemId, 'merged', 'out', null, toItemId, null, null],
        [toItemId, 'merged', 'in', null, itemId, null, null],
      ],
    ],
    [
      WorkItemEvent.RecallAssessed({
        recall: recalledMaterial,
        itemId,
        sourceId: idOf(3),
        position,
        assessment: 'duplicate',
        questionId: Option.some(idOf(5)),
      }),
      [[itemId, 'assessment', 'duplicate', idOf(3), idOf(5), 2, null]],
    ],
    [
      WorkItemEvent.TextRedacted(redacted),
      [[itemId, 'redaction', 'note', idOf(3), idOf(4), 2, null]],
    ],
    [
      WorkItemEvent.TextRestored(redacted),
      [[itemId, 'restored', 'note', idOf(3), idOf(4), 2, null]],
    ],
    [
      WorkItemEvent.FixLinked({ itemId, type: 'oral_question', revisionId: idOf(6), at }),
      [[itemId, 'fix', 'oral_question', null, idOf(6), null, null]],
    ],
    [
      WorkItemEvent.QuestionDeveloped({
        itemId,
        sourceId: idOf(3),
        position,
        type: 'oral_question',
        questionId: idOf(5),
      }),
      [[itemId, 'developed', 'oral_question', idOf(3), idOf(5), 2, null]],
    ],
    [WorkItemEvent.FixPublished({ itemId, revisionId: idOf(6), at }), []],
    [
      WorkItemEvent.TargetAdded({
        itemId,
        target: { type: 'written_question', targetId: idOf(7) },
      }),
      [],
    ],
  ])('records %o', (event, entries) => {
    expect(summaryOf(event)).toEqual(entries)
  })

  it('keeps the reason an item was closed for with its status', () => {
    const event = WorkItemEvent.StatusChanged({
      itemId,
      status: 'dismissed',
      reason: Option.some('Duplikat.'),
    })

    expect(historyOf(event)).toMatchObject([
      { kind: 'status', value: Option.some('dismissed'), reason: Option.some('Duplikat.') },
    ])
  })

  it('records the build an edition review was opened for', () => {
    expect(historyOfBuild(itemId, 'eli_build', idOf(8))).toMatchObject({
      itemId,
      kind: 'attached',
      value: Option.some('eli_build'),
      sourceId: Option.some(idOf(8)),
    })
  })
})
