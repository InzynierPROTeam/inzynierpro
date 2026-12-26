import { describe, expect, it } from '@effect/vitest'
import {
  AttemptQuestionPosition,
  inProgressAttempt,
  type MockExamAttemptStatus,
  pausedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Effect, Layer, Option } from 'effect'
import { PathPermissionDenied } from '~backend/modules/preparation/public.js'

import { MockExamAttemptPaused } from '../domain/MockExamErrors.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as LearnerPathFixtures from '../testing/LearnerPathFixtures.js'
import * as GetAttemptQuestionQuery from './GetAttemptQuestionQuery.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'

const read = GetAttemptQuestionQuery.execute({
  ...AttemptFixtures.attemptKey,
  position: AttemptQuestionPosition.make(1),
})

const stored = (found: Option.Option<MockExamAttemptStatus>) =>
  Layer.mergeAll(
    LearnerPathFixtures.assignedPath(),
    Layer.mock(MockExamAttemptReader)({
      question: () =>
        Effect.succeed(
          Option.map(found, status => ({ status, question: AttemptFixtures.unansweredQuestion })),
        ),
    }),
  )

describe('GetAttemptQuestionQuery', () => {
  it.effect('gives the question of a running attempt', () =>
    Effect.gen(function* () {
      expect(yield* read).toEqual(Option.some(AttemptFixtures.unansweredQuestion))
    }).pipe(Effect.provide(stored(Option.some(inProgressAttempt)))),
  )

  it.effect('hides the questions of a paused attempt', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(read)).toEqual(new MockExamAttemptPaused())
    }).pipe(Effect.provide(stored(Option.some(pausedAttempt)))),
  )

  it.effect('gives nothing for a position the attempt does not have', () =>
    Effect.gen(function* () {
      expect(yield* read).toEqual(Option.none())
    }).pipe(Effect.provide(stored(Option.none()))),
  )

  it.effect('reads nothing for a learner without access to the path', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(read)).toEqual(new PathPermissionDenied())
    }).pipe(
      Effect.provide(
        Layer.merge(LearnerPathFixtures.unassignedPath, Layer.mock(MockExamAttemptReader)({})),
      ),
    ),
  )
})
