import { describe, expect, it } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { DateTime, Effect, Layer, Option } from 'effect'
import { OfficialProcess } from '~backend/modules/qualifications/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import { openCurrentChecklist } from './CurrentChecklist.js'
import { ChecklistReader } from './ports/ChecklistReader.js'
import { ChecklistRepository } from './ports/ChecklistRepository.js'

const tickedAt = DateTime.makeUnsafe('2027-01-02T08:00:00.000Z')
const items = [LearnerFixtures.checklistItem(1, true), LearnerFixtures.checklistItem(2)]

const previousTicks = items.map(item => ({
  checklistId: LearnerFixtures.checklistId(1),
  itemId: item.id,
  tickedAt,
}))

const previousSession = ExamSessionId.make(LearnerFixtures.uuid(8))

const setUp = (latest: ReturnType<typeof LearnerFixtures.checklistHeader> | undefined) => {
  const journal = makeJournal()

  const layer = Layer.mergeAll(
    Layer.mock(OfficialProcess)({ checklistItems: () => Effect.succeed(items) }),
    Layer.mock(ChecklistReader)({
      latest: () => Effect.succeed(Option.fromNullishOr(latest)),

      ticks: () => Effect.succeed(previousTicks),
    }),
    Layer.mock(ChecklistRepository)({
      add: (_userId, _pathId, added) =>
        journal
          .note(`add checklist ${added.sequence}`)
          .pipe(Effect.as({ ...added, id: LearnerFixtures.checklistId(added.sequence) })),
      addMarks: (_userId, _pathId, marks) =>
        journal.note(`mark ${marks.map(mark => mark.itemId).join()}`),
    }),
  )

  const open = openCurrentChecklist(
    LearnerFixtures.userId,
    LearnerFixtures.pathId,
    LearnerFixtures.learnerPath,
  ).pipe(Effect.provide(layer))

  return { journal, open }
}

describe('CurrentChecklist', () => {
  it.effect('keeps the checklist of the session', () => {
    const { journal, open } = setUp(LearnerFixtures.checklistHeader(1))

    return Effect.gen(function* () {
      expect((yield* open).ticks).toEqual(previousTicks)
      expect(journal.entries).toEqual([])
    })
  })

  it.effect('creates the first one without ticks', () => {
    const { journal, open } = setUp(undefined)

    return Effect.gen(function* () {
      expect((yield* open).ticks).toEqual([])
      expect(journal.entries).toEqual(['add checklist 1'])
    })
  })

  it.effect('carries the session-independent ticks into the checklist of a new session', () => {
    const { journal, open } = setUp(LearnerFixtures.checklistHeader(1, previousSession))

    return Effect.gen(function* () {
      expect((yield* open).ticks).toEqual([
        {
          checklistId: LearnerFixtures.checklistId(2),
          itemId: LearnerFixtures.itemId(1),
          tickedAt,
        },
      ])
      expect(journal.entries).toEqual(['add checklist 2', `mark ${LearnerFixtures.itemId(1)}`])
    })
  })
})
