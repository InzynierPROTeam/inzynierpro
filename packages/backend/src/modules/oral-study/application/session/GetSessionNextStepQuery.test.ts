import { describe, expect, it } from '@effect/vitest'
import {
  continueStudyNextStep,
  favoritesStudySession,
  regularStudySession,
  reviewNextStep,
  reviewStudySession,
  startStudyNextStep,
  type StudySessionKind,
} from '@inzpro/domain/modules/learning/study-session'
import { Effect, Layer, Option } from 'effect'

import type { StudySession } from '../../domain/session/StudySession.js'
import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { ReviewQueueReader } from '../ports/ReviewQueueReader.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import { StudySessionReader } from '../ports/StudySessionReader.js'
import * as GetSessionNextStepQuery from './GetSessionNextStepQuery.js'

const { pathId, userId } = ApplicationFixtures

describe('GetSessionNextStepQuery', () => {
  const run = ({
    session,
    due = () => 0,
    unfinished = Option.none(),
    continued = [],
  }: {
    readonly session: Option.Option<StudySession>
    readonly due?: (inCategory: boolean) => number
    readonly unfinished?: Option.Option<StudySession>
    readonly continued?: Array<unknown>
  }) =>
    GetSessionNextStepQuery.execute({ userId, pathId, sessionId: StudyFixtures.sessionId }).pipe(
      Effect.provide(
        Layer.mergeAll(
          ApplicationFixtures.assignedPath,
          Layer.mock(StudySessionReader)({
            find: () => Effect.succeed(session),
            latestUnfinished: () => Effect.succeed(unfinished),
            latest: () => Effect.succeedSome(ApplicationFixtures.storedSession()),
          }),
          Layer.mock(ReviewQueueReader)({
            queue: (_, __, categoryId) =>
              Effect.succeed({
                dueCount: ApplicationFixtures.count(due(Option.isSome(categoryId))),
                nextDueAt: Option.none(),
              }),
          }),
          Layer.mock(StudyMaterialReader)({
            groups: () => Effect.succeed([]),
            learningRound: () => Effect.succeed(ApplicationFixtures.roundProgress()),
            nextCategory: (_, __, { fromCategoryId }) =>
              Effect.sync(() => {
                continued.push(fromCategoryId)

                return Option.some(ApplicationFixtures.categoryPool())
              }),
          }),
        ),
      ),
    )

  const regular = ApplicationFixtures.storedSession({ kind: regularStudySession })

  it.effect('has no next step for a session the learner does not have', () =>
    Effect.gen(function* () {
      expect(yield* run({ session: Option.none() })).toEqual(Option.none())
    }),
  )

  it.effect('suggests the reviews left in the reviewed category', () =>
    Effect.gen(function* () {
      const step = yield* run({
        session: Option.some(ApplicationFixtures.storedSession({ kind: reviewStudySession })),
        due: inCategory => (inCategory ? 3 : 9),
      })

      expect(Option.getOrThrow(step)).toMatchObject({
        type: reviewNextStep,
        category: Option.some({ id: StudyFixtures.categoryId }),
        dueQuestionCount: 3,
      })
    }),
  )

  it.effect('suggests reviews of the whole path once enough have piled up', () =>
    Effect.gen(function* () {
      const step = yield* run({ session: Option.some(regular), due: () => 25 })

      expect(Option.getOrThrow(step)).toMatchObject({
        type: reviewNextStep,
        category: Option.none(),
        dueQuestionCount: 25,
      })
    }),
  )

  it.effect('counts ten due reviews as enough to suggest them', () =>
    Effect.gen(function* () {
      const step = yield* run({ session: Option.some(regular), due: () => 10 })

      expect(Option.getOrThrow(step).type).toBe(reviewNextStep)
    }),
  )

  it.effect('keeps a smaller pile of reviews for later', () =>
    Effect.gen(function* () {
      const step = yield* run({ session: Option.some(regular), due: () => 9 })

      expect(Option.getOrThrow(step).type).toBe(startStudyNextStep)
    }),
  )

  it.effect('continues the unfinished study session', () =>
    Effect.gen(function* () {
      const step = yield* run({ session: Option.some(regular), unfinished: Option.some(regular) })

      expect(Option.getOrThrow(step)).toEqual({ type: continueStudyNextStep, session: regular })
    }),
  )

  const finished: ReadonlyArray<StudySessionKind> = [regularStudySession, favoritesStudySession]

  it.effect.each(finished)('starts the next category after a %s session', kind =>
    Effect.gen(function* () {
      const step = yield* run({
        session: Option.some(ApplicationFixtures.storedSession({ kind })),
      })

      expect(Option.getOrThrow(step).type).toBe(startStudyNextStep)
    }),
  )

  it.effect.each(finished)('continues from the last studied category after a %s session', kind =>
    Effect.gen(function* () {
      const continued: Array<unknown> = []

      yield* run({
        session: Option.some(ApplicationFixtures.storedSession({ kind })),
        continued,
      })

      expect(continued).toEqual([Option.some(StudyFixtures.categoryId)])
    }),
  )
})
