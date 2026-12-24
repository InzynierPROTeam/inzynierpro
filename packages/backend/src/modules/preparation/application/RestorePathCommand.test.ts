import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import { AssignmentRepository } from './ports/AssignmentRepository.js'
import * as RestorePathCommand from './RestorePathCommand.js'

describe('RestorePathCommand', () => {
  it.effect('restores the path under the account lock', () => {
    const journal = makeJournal()

    const layer = Layer.mergeAll(
      LearnerFixtures.lockingLearner(journal),
      LearnerFixtures.openPath(journal),
      Layer.mock(AssignmentRepository)({ restore: () => journal.note('restore') }),
    )

    return Effect.gen(function* () {
      expect(
        yield* RestorePathCommand.execute({
          userId: LearnerFixtures.userId,
          pathId: LearnerFixtures.pathId,
        }),
      ).toMatchObject({
        archived: false,
      })
      expect(journal.entries).toEqual(['begin', 'lock user', 'read path', 'restore', 'commit'])
    }).pipe(Effect.provide(layer))
  })
})
