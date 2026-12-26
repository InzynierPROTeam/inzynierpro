import { describe, expect, it } from '@effect/vitest'
import { UserQualificationPathVersion } from '@inzpro/domain/modules/preparation/user-qualification-path'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import { PathAssignments } from './PathAssignments.js'
import { AssignmentRepository } from './ports/AssignmentRepository.js'

describe('PathAssignments', () => {
  it.effect('locks an assignment and advances its version', () => {
    const journal = makeJournal()
    const next = UserQualificationPathVersion.make(3)

    const layer = PathAssignments.layer.pipe(
      Layer.provide(
        Layer.mock(AssignmentRepository)({
          lockForShare: () => journal.note('share'),
          lockForUpdate: () => journal.note('update'),
          advanceVersion: () => journal.note('advance').pipe(Effect.as(next)),
        }),
      ),
    )

    return Effect.gen(function* () {
      const pathAssignments = yield* PathAssignments

      yield* pathAssignments.lockForShare(LearnerFixtures.userId, LearnerFixtures.pathId)
      yield* pathAssignments.lockForUpdate(LearnerFixtures.userId, LearnerFixtures.pathId)

      expect(
        yield* pathAssignments.advanceVersion(LearnerFixtures.userId, LearnerFixtures.pathId),
      ).toBe(next)
      expect(journal.entries).toEqual(['share', 'update', 'advance'])
    }).pipe(Effect.provide(layer))
  })
})
