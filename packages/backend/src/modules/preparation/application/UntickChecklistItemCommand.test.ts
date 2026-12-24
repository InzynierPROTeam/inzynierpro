import { describe, expect, it } from '@effect/vitest'
import { DateTime, Effect, Layer, Option } from 'effect'
import { OfficialProcess } from '~backend/modules/qualifications/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import { ChecklistReader } from './ports/ChecklistReader.js'
import { ChecklistRepository } from './ports/ChecklistRepository.js'
import { ChecklistItemNotFound, ChecklistNotCurrent } from './PreparationApplicationErrors.js'
import * as UntickChecklistItemCommand from './UntickChecklistItemCommand.js'

const setUp = (ticked: ReadonlyArray<number>) => {
  const journal = makeJournal()
  const tickedAt = DateTime.makeUnsafe('2027-01-02T08:00:00.000Z')

  const layer = Layer.mergeAll(
    LearnerFixtures.lockingLearner(journal),
    LearnerFixtures.openPath(journal),
    Layer.mock(OfficialProcess)({
      checklistItems: () =>
        Effect.succeed([LearnerFixtures.checklistItem(1), LearnerFixtures.checklistItem(2)]),
    }),
    Layer.mock(ChecklistReader)({
      latest: () => Effect.succeedSome(LearnerFixtures.checklistHeader(1)),
      ticks: () =>
        Effect.succeed(
          ticked.map(number => ({
            checklistId: LearnerFixtures.checklistId(1),
            itemId: LearnerFixtures.itemId(number),
            tickedAt,
          })),
        ),
    }),
    Layer.mock(ChecklistRepository)({
      addMarks: (_userId, _pathId, marks) =>
        journal.note(`mark ${marks.map(mark => mark.isTicked).join()}`),
    }),
  )

  return { journal, layer }
}

const execute = (checklist = LearnerFixtures.checklistId(1), item = LearnerFixtures.itemId(2)) =>
  UntickChecklistItemCommand.execute({
    userId: LearnerFixtures.userId,
    pathId: LearnerFixtures.pathId,
    checklistId: checklist,
    itemId: item,
  })

describe('UntickChecklistItemCommand', () => {
  it.effect('unticks the item and answers with the new state', () => {
    const { journal, layer } = setUp([1, 2])

    return Effect.gen(function* () {
      const { entries } = yield* execute()

      expect(entries.map(entry => Option.isSome(entry.tickedAt))).toEqual([true, false])
      expect(journal.entries).toEqual(['begin', 'lock user', 'read path', 'mark false', 'commit'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('writes nothing when repeated', () => {
    const { journal, layer } = setUp([])

    return Effect.gen(function* () {
      yield* execute()
      expect(journal.entries).toEqual(['begin', 'lock user', 'read path', 'commit'])
    }).pipe(Effect.provide(layer))
  })

  it.effect.each([
    {
      refused: 'an old checklist',
      change: execute(LearnerFixtures.checklistId(9)),
      error: new ChecklistNotCurrent(),
    },
    {
      refused: 'an item of another chamber',
      change: execute(LearnerFixtures.checklistId(1), LearnerFixtures.itemId(9)),
      error: new ChecklistItemNotFound(),
    },
  ])('refuses $refused', ({ change, error }) => {
    const { journal, layer } = setUp([])

    return Effect.gen(function* () {
      expect(yield* Effect.flip(change)).toEqual(error)
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
