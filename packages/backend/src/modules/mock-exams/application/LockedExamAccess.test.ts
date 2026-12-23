import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { AssignmentService, PreparationReader } from '~backend/modules/preparation/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as LearnerPathFixtures from '../testing/LearnerPathFixtures.js'
import { requireLockedExamAccess } from './LockedExamAccess.js'

const { userId, pathId } = AttemptFixtures.attemptKey

describe('LockedExamAccess', () => {
  it.effect('locks the assignment before it reads what the assignment opens', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      expect(yield* requireLockedExamAccess(userId, pathId)).toEqual(
        LearnerPathFixtures.learnerPath(),
      )
      expect(journal.entries).toEqual(['lock assignment', 'read path'])
    }).pipe(
      Effect.provide(
        Layer.merge(
          Layer.mock(AssignmentService)({
            lockForShare: () => journal.note('lock assignment'),
          }),
          Layer.mock(PreparationReader)({
            path: () =>
              journal
                .note('read path')
                .pipe(Effect.as(Option.some(LearnerPathFixtures.learnerPath()))),
          }),
        ),
      ),
    )
  })
})
