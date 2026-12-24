import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import * as ArchivePathCommand from './ArchivePathCommand.js'
import { AssignmentRepository } from './ports/AssignmentRepository.js'

describe('ArchivePathCommand', () => {
  it.effect.each([
    { state: 'an active', archived: false, writes: ['archive'] },
    { state: 'an archived', archived: true, writes: [] },
  ])('leaves $state path archived', ({ archived, writes }) => {
    const journal = makeJournal()

    const layer = Layer.mergeAll(
      LearnerFixtures.lockingLearner(journal),
      LearnerFixtures.openPath(journal, { ...LearnerFixtures.learnerPath, archived }),
      Layer.mock(AssignmentRepository)({ archive: () => journal.note('archive') }),
    )

    return Effect.gen(function* () {
      expect(
        yield* ArchivePathCommand.execute({
          userId: LearnerFixtures.userId,
          pathId: LearnerFixtures.pathId,
        }),
      ).toMatchObject({
        archived: true,
      })
      expect(journal.entries).toEqual(['begin', 'lock user', 'read path', ...writes, 'commit'])
    }).pipe(Effect.provide(layer))
  })
})
