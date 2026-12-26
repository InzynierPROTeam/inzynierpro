import { describe, expect, it } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { DateTime, Option, Schema } from 'effect'

import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import * as ChecklistPolicy from './ChecklistPolicy.js'

const tickedAt = DateTime.makeUnsafe('2027-01-02T08:00:00.000Z')

const tick = (number: number) => ({
  checklistId: LearnerFixtures.checklistId(1),
  itemId: LearnerFixtures.itemId(number),
  tickedAt,
})

const otherSession = ExamSessionId.make(LearnerFixtures.uuid(8))

describe('ChecklistPolicy', () => {
  it('takes the latest checklist as current only for the session of the goal', () => {
    const latest = Option.some(LearnerFixtures.checklistHeader(1))
    const { examSessionId } = LearnerFixtures.learnerPath.goal

    expect(ChecklistPolicy.currentChecklist(latest, examSessionId)).toEqual(latest)
    expect(ChecklistPolicy.currentChecklist(latest, otherSession)).toEqual(Option.none())
    expect(ChecklistPolicy.currentChecklist(Option.none(), examSessionId)).toEqual(Option.none())
  })

  it('numbers checklists from one', () => {
    expect(ChecklistPolicy.nextChecklistSequence(Option.none())).toBe(1)
    expect(
      ChecklistPolicy.nextChecklistSequence(Option.some(LearnerFixtures.checklistHeader(4))),
    ).toBe(5)
  })

  it('carries over only ticked session-independent items that are still on the list', () => {
    const items = [
      LearnerFixtures.checklistItem(1, true),
      LearnerFixtures.checklistItem(2),
      LearnerFixtures.checklistItem(3, true),
    ]

    expect(ChecklistPolicy.carriedOverTicks(items, [tick(1), tick(2), tick(9)])).toEqual([
      { itemId: LearnerFixtures.itemId(1), tickedAt },
    ])
  })

  it.prop(
    'keeps the order of the items and ticks exactly the ticked ones',
    [Schema.Array(Schema.Boolean)],
    ([ticked]) => {
      const items = ticked.map((_, number) => LearnerFixtures.checklistItem(number))
      const ticks = ticked.flatMap((isTicked, number) => (isTicked ? [tick(number)] : []))
      const entries = ChecklistPolicy.checklistEntries(items, ticks.toReversed())

      expect(entries.map(entry => entry.id)).toEqual(items.map(item => item.id))
      expect(entries.map(entry => Option.isSome(entry.tickedAt))).toEqual(ticked)
    },
  )

  it('shows a checklist with the session of the goal', () => {
    const header = LearnerFixtures.checklistHeader(1)
    const { goal } = LearnerFixtures.learnerPath

    expect(
      ChecklistPolicy.checklistForGoal(header, goal, [LearnerFixtures.checklistItem(1)], [tick(1)]),
    ).toEqual({
      id: header.id,
      createdAt: header.createdAt,
      examSession: {
        id: goal.examSessionId,
        name: goal.sessionName,
        writtenAt: goal.writtenAt,
        isConfirmed: true,
      },
      entries: [{ ...LearnerFixtures.checklistItem(1), tickedAt: Option.some(tickedAt) }],
    })
  })
})
