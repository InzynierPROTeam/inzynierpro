import { describe, expect, it } from '@effect/vitest'
import {
  bothExamAccess,
  oralExamAccess,
  writtenExamAccess,
} from '@inzpro/domain/modules/preparation/exam-access'
import { Effect, Result } from 'effect'
import { PathPermissionDenied } from '~backend/modules/preparation/public.js'

import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as LearnerPathFixtures from '../testing/LearnerPathFixtures.js'
import { requireExamAccess } from './ExamAccess.js'

const { userId, pathId } = AttemptFixtures.attemptKey

const denied = Result.fail(new PathPermissionDenied())

describe('ExamAccess', () => {
  it.effect.each([
    {
      opening: 'written access',
      path: LearnerPathFixtures.learnerPath({ accessScope: writtenExamAccess }),
    },
    {
      opening: 'both parts',
      path: LearnerPathFixtures.learnerPath({ accessScope: bothExamAccess }),
    },
  ])('opens the mock exam of a path with $opening', ({ path }) =>
    Effect.gen(function* () {
      expect(yield* requireExamAccess(userId, pathId)).toEqual(path)
    }).pipe(Effect.provide(LearnerPathFixtures.assignedPath(path))),
  )

  it.effect.each([
    {
      refused: 'an oral-only path',
      reader: LearnerPathFixtures.assignedPath(
        LearnerPathFixtures.learnerPath({ accessScope: oralExamAccess }),
      ),
    },
    {
      refused: 'an archived path',
      reader: LearnerPathFixtures.assignedPath(LearnerPathFixtures.learnerPath({ archived: true })),
    },
    { refused: 'a path never assigned', reader: LearnerPathFixtures.unassignedPath },
  ])('keeps the mock exam of $refused closed', ({ reader }) =>
    Effect.gen(function* () {
      expect(yield* Effect.result(requireExamAccess(userId, pathId))).toEqual(denied)
    }).pipe(Effect.provide(reader)),
  )
})
