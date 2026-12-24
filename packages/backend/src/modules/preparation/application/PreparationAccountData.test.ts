import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import { AssignmentRepository } from './ports/AssignmentRepository.js'
import { ChecklistRepository } from './ports/ChecklistRepository.js'
import { PreparationAccountData } from './PreparationAccountData.js'

describe('PreparationAccountData', () => {
  it.effect('locks the paths, resets the checklists of one and forgets the account', () => {
    const journal = makeJournal()

    const layer = PreparationAccountData.layer.pipe(
      Layer.provide(
        Layer.merge(
          Layer.mock(AssignmentRepository)({
            lockAll: () => journal.note('lock').pipe(Effect.as([LearnerFixtures.pathId])),
            deleteAccount: () => journal.note('forget assignments'),
          }),
          Layer.mock(ChecklistRepository)({ resetPath: () => journal.note('reset checklists') }),
        ),
      ),
    )

    return Effect.gen(function* () {
      const preparationAccountData = yield* PreparationAccountData

      expect(yield* preparationAccountData.lockAssignedPaths(LearnerFixtures.userId)).toEqual([
        LearnerFixtures.pathId,
      ])
      yield* preparationAccountData.resetPath(LearnerFixtures.userId, LearnerFixtures.pathId)
      yield* preparationAccountData.forgetAccount(LearnerFixtures.userId)
      expect(journal.entries).toEqual(['lock', 'reset checklists', 'forget assignments'])
    }).pipe(Effect.provide(layer))
  })
})
