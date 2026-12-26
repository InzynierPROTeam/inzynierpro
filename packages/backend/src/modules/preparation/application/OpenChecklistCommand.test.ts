import { describe, expect, it } from '@effect/vitest'
import { DateTime, Effect, Layer, Option } from 'effect'
import { OfficialProcess } from '~backend/modules/qualifications/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import * as OpenChecklistCommand from './OpenChecklistCommand.js'
import { ChecklistReader } from './ports/ChecklistReader.js'
import { ChecklistRepository } from './ports/ChecklistRepository.js'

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

describe('OpenChecklistCommand', () => {
  it.effect('answers with the items and their ticks under the account lock', () => {
    const { journal, layer } = setUp([2])

    return Effect.gen(function* () {
      const checklist = yield* OpenChecklistCommand.execute({
        userId: LearnerFixtures.userId,
        pathId: LearnerFixtures.pathId,
      })

      expect(checklist.entries.map(entry => Option.isSome(entry.tickedAt))).toEqual([false, true])
      expect(journal.entries).toEqual(['begin', 'lock user', 'read path', 'commit'])
    }).pipe(Effect.provide(layer))
  })
})
