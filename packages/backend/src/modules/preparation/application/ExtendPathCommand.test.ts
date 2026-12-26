import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import * as ExtendPathCommand from './ExtendPathCommand.js'
import { AssignmentRepository } from './ports/AssignmentRepository.js'

describe('ExtendPathCommand', () => {
  it.effect.each([
    { accessScope: 'written' as const, writes: ['scope both', 'add goal 4 both'] },
    { accessScope: 'both' as const, writes: [] },
  ])('widens a $accessScope path to both parts once', ({ accessScope, writes }) => {
    const journal = makeJournal()

    const layer = Layer.mergeAll(
      LearnerFixtures.lockingLearner(journal),
      LearnerFixtures.openPath(journal, { ...LearnerFixtures.learnerPath, accessScope }),
      Layer.mock(AssignmentRepository)({
        setAccessScope: (_userId, _pathId, scope) => journal.note(`scope ${scope}`),
        addGoal: (_userId, _pathId, goal) =>
          journal.note(`add goal ${goal.version} ${goal.accessScopeAtChange}`),
      }),
    )

    return Effect.gen(function* () {
      yield* ExtendPathCommand.execute({
        userId: LearnerFixtures.userId,
        pathId: LearnerFixtures.pathId,
      })
      expect(journal.entries).toEqual(['begin', 'lock user', 'read path', ...writes, 'commit'])
    }).pipe(Effect.provide(layer))
  })
})
