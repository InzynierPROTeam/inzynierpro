import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { DateTime, Option } from 'effect'
import { describe, expect, test } from 'vitest'

import {
  cosmeticPublication,
  initialPublication,
  type QuestionEvent,
  type QuestionEventKind,
  revisionWithdrawal,
  substantivePublication,
} from './MaterialUpdate.js'
import * as MaterialUpdatePolicy from './MaterialUpdatePolicy.js'

const first = WrittenQuestionId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b01')
const second = WrittenQuestionId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b02')

const event = (
  questionId: WrittenQuestionId,
  kind: QuestionEventKind,
  minute: number,
): QuestionEvent<WrittenQuestionId> => ({
  questionId,
  kind,
  at: DateTime.makeUnsafe(`2026-12-02T08:${String(minute).padStart(2, '0')}:00.000Z`),
})

describe('changed questions of a material update', () => {
  test('a substantive revision is an update, a first publication is new and a withdrawal is withdrawn', () => {
    expect(
      MaterialUpdatePolicy.changedQuestions([
        event(first, substantivePublication, 1),
        event(second, initialPublication, 2),
        event(
          WrittenQuestionId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b03'),
          revisionWithdrawal,
          3,
        ),
      ]),
    ).toEqual([
      { questionId: first, change: 'updated' },
      { questionId: second, change: 'new' },
      { questionId: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b03', change: 'withdrawn' },
    ])
  })

  test('a cosmetic revision is never announced', () => {
    expect(MaterialUpdatePolicy.changedQuestions([event(first, cosmeticPublication, 1)])).toEqual(
      [],
    )
  })

  test('a question announces one change however many revisions it had', () => {
    expect(
      MaterialUpdatePolicy.changedQuestions([
        event(first, substantivePublication, 1),
        event(first, cosmeticPublication, 2),
        event(first, substantivePublication, 3),
        event(second, initialPublication, 1),
        event(second, substantivePublication, 2),
      ]),
    ).toEqual([
      { questionId: first, change: 'updated' },
      { questionId: second, change: 'new' },
    ])
  })

  test('a question withdrawn last is withdrawn, one republished after its withdrawal is updated', () => {
    expect(
      MaterialUpdatePolicy.changedQuestions([
        event(first, substantivePublication, 1),
        event(first, revisionWithdrawal, 2),
        event(second, revisionWithdrawal, 1),
        event(second, substantivePublication, 2),
      ]),
    ).toEqual([
      { questionId: first, change: 'withdrawn' },
      { questionId: second, change: 'updated' },
    ])
  })

  test('a question published and withdrawn before anyone was told is not announced', () => {
    expect(
      MaterialUpdatePolicy.changedQuestions([
        event(first, initialPublication, 1),
        event(first, revisionWithdrawal, 2),
      ]),
    ).toEqual([])
  })

  test('a withdrawal followed only by a cosmetic revision is not announced', () => {
    expect(
      MaterialUpdatePolicy.changedQuestions([
        event(first, revisionWithdrawal, 1),
        event(first, cosmeticPublication, 2),
      ]),
    ).toEqual([])
  })
})

describe('counts of a material update notice', () => {
  const oral = OralQuestionId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b11')

  const changes = {
    written: [
      { questionId: first, change: 'updated' as const },
      { questionId: second, change: 'updated' as const },
    ],
    oral: [
      { questionId: oral, change: 'new' as const },
      {
        questionId: OralQuestionId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b12'),
        change: 'withdrawn' as const,
      },
    ],
  }

  test('a learner with both exam parts counts every change', () => {
    expect(MaterialUpdatePolicy.noticeCounts(changes, 'both')).toEqual(
      Option.some({ updatedQuestionCount: 2, newQuestionCount: 1, withdrawnQuestionCount: 1 }),
    )
  })

  test('a learner counts only the changes in their exam access scope', () => {
    expect(MaterialUpdatePolicy.noticeCounts(changes, 'written')).toEqual(
      Option.some({ updatedQuestionCount: 2, newQuestionCount: 0, withdrawnQuestionCount: 0 }),
    )
    expect(MaterialUpdatePolicy.noticeCounts(changes, 'oral')).toEqual(
      Option.some({ updatedQuestionCount: 0, newQuestionCount: 1, withdrawnQuestionCount: 1 }),
    )
  })

  test('a learner whose scope has no changes gets no counts', () => {
    expect(
      MaterialUpdatePolicy.noticeCounts({ written: [], oral: changes.oral }, 'written'),
    ).toEqual(Option.none())
  })
})

describe('time of the daily material update run', () => {
  test.each([
    ['in winter', '2027-01-15T12:00:00Z', '2027-01-15T05:00:00.000Z'],
    ['in summer', '2027-07-15T12:00:00Z', '2027-07-15T04:00:00.000Z'],
    ['on the day clocks move forward', '2027-03-28T12:00:00Z', '2027-03-28T04:00:00.000Z'],
    ['on the day clocks move back', '2027-10-31T12:00:00Z', '2027-10-31T05:00:00.000Z'],
    ['just after midnight in Warsaw', '2027-07-14T22:30:00Z', '2027-07-15T04:00:00.000Z'],
  ])('is 06:00 in Warsaw %s', (_, now, runAt) => {
    expect(
      DateTime.formatIso(MaterialUpdatePolicy.materialUpdateRunAt(DateTime.makeUnsafe(now))),
    ).toBe(runAt)
  })
})
