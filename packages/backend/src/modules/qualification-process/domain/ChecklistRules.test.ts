import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import {
  ChecklistItemId,
  UserQualificationChecklistId,
} from '@inzpro/domain/modules/qualification-process/checklist'
import { DateTime, Option } from 'effect'
import { describe, expect, test } from 'vitest'
import type { ChecklistItem } from '~backend/modules/qualifications/public.js'

import { type ChecklistHeader, ChecklistSequence, type ChecklistTick } from './ChecklistModel.js'
import {
  carriedOverTicks,
  checklistEntries,
  currentChecklist,
  nextChecklistSequence,
} from './ChecklistRules.js'

const springSession = ExamSessionId.make('90000000-0000-7000-8000-000000000001')
const autumnSession = ExamSessionId.make('90000000-0000-7000-8000-000000000002')
const previousChecklist = UserQualificationChecklistId.make('58000000-0000-7000-8000-000000000001')

const item = (index: number, carriesOver: boolean): ChecklistItem => ({
  id: ChecklistItemId.make(`59000000-0000-7000-8000-00000000000${index}`),
  text: `Item ${index}`,
  stageId: Option.none(),
  carriesOver,
})

const practiceDocuments = item(1, true)
const application = item(2, false)
const portalAccount = item(3, true)

const tick = (target: ChecklistItem, tickedAt: string): ChecklistTick => ({
  checklistId: previousChecklist,
  itemId: target.id,
  tickedAt: DateTime.makeUnsafe(tickedAt),
})

const header = (examSessionId: ExamSessionId): ChecklistHeader => ({
  id: previousChecklist,
  sequence: ChecklistSequence.make(2),
  examSessionId,
  createdAt: DateTime.makeUnsafe('2026-10-01T10:00:00.000Z'),
})

describe('current checklist', () => {
  test('the latest checklist stays current while the goal keeps its session', () => {
    const latest = header(springSession)

    expect(currentChecklist(Option.some(latest), springSession)).toEqual(Option.some(latest))
  })

  test('a session change or a first view needs a new checklist', () => {
    expect(currentChecklist(Option.some(header(springSession)), autumnSession)).toEqual(
      Option.none(),
    )
    expect(currentChecklist(Option.none(), springSession)).toEqual(Option.none())
  })

  test('a new checklist follows the latest one', () => {
    expect(nextChecklistSequence(Option.none())).toBe(1)
    expect(nextChecklistSequence(Option.some(header(springSession)))).toBe(3)
  })
})

test('only ticked items marked as carrying over move to the new checklist, keeping their tick time', () => {
  const carried = carriedOverTicks(
    [practiceDocuments, application, portalAccount],
    [
      tick(practiceDocuments, '2026-09-01T08:00:00.000Z'),
      tick(application, '2026-09-02T08:00:00.000Z'),
    ],
  )

  expect(carried).toEqual([
    { itemId: practiceDocuments.id, tickedAt: DateTime.makeUnsafe('2026-09-01T08:00:00.000Z') },
  ])
})

test('entries list every item in order and only declared ticks count as done', () => {
  const entries = checklistEntries(
    [practiceDocuments, application, portalAccount],
    [tick(application, '2026-09-02T08:00:00.000Z')],
  )

  expect(entries.map(entry => [entry.id, Option.getOrNull(entry.tickedAt)])).toEqual([
    [practiceDocuments.id, null],
    [application.id, DateTime.makeUnsafe('2026-09-02T08:00:00.000Z')],
    [portalAccount.id, null],
  ])
})
