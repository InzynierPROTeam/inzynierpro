import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import * as ApplicationFixtures from '../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../testing/StudyFixtures.js'
import * as GetReviewPreviewQuery from './GetReviewPreviewQuery.js'
import { ReviewQueueReader } from './ports/ReviewQueueReader.js'
import { StudyMaterialReader } from './ports/StudyMaterialReader.js'

const { pathId, userId } = ApplicationFixtures

describe('GetReviewPreviewQuery', () => {
  const run = (categoryId: Option.Option<typeof StudyFixtures.categoryId>, onPath = true) =>
    GetReviewPreviewQuery.execute({ userId, pathId, categoryId, questionScope: 'path' }).pipe(
      Effect.provide(
        Layer.mergeAll(
          ApplicationFixtures.assignedPath,
          Layer.mock(StudyMaterialReader)({
            learningRound: () => Effect.succeed(ApplicationFixtures.roundProgress()),
            category: () =>
              Effect.succeed(
                onPath ? Option.some(ApplicationFixtures.categoryPool()) : Option.none(),
              ),
          }),
          Layer.mock(ReviewQueueReader)({
            queue: () =>
              Effect.succeed({ dueCount: ApplicationFixtures.count(30), nextDueAt: Option.none() }),
          }),
        ),
      ),
    )

  it.effect('previews the whole path', () =>
    Effect.gen(function* () {
      const preview = yield* run(Option.none())

      expect(Option.getOrThrow(preview)).toMatchObject({
        queue: { dueCount: 30 },
        settings: Option.some({ defaultQuestionCount: 10 }),
      })
      expect(Option.getOrThrow(preview).category).toEqual(Option.none())
    }),
  )

  it.effect('names the asked category', () =>
    Effect.gen(function* () {
      const preview = yield* run(Option.some(StudyFixtures.categoryId))

      expect(Option.getOrThrow(preview).category).toEqual(
        Option.some(ApplicationFixtures.categoryPool()),
      )
    }),
  )

  it.effect('has nothing for a category outside the path', () =>
    Effect.gen(function* () {
      expect(yield* run(Option.some(StudyFixtures.categoryId), false)).toEqual(Option.none())
    }),
  )
})
