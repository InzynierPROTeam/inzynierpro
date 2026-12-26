import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { PersonalQuestionReader } from '../ports/PersonalQuestionReader.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import * as GetFavoritesPreviewQuery from './GetFavoritesPreviewQuery.js'

const { pathId, userId } = ApplicationFixtures

describe('GetFavoritesPreviewQuery', () => {
  const run = (categoryId: Option.Option<typeof StudyFixtures.categoryId>, onPath = true) =>
    GetFavoritesPreviewQuery.execute({ userId, pathId, categoryId }).pipe(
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
          Layer.mock(PersonalQuestionReader)({
            favoriteCount: () => Effect.succeed(ApplicationFixtures.count(30)),
          }),
        ),
      ),
    )

  it.effect('previews the whole path', () =>
    Effect.gen(function* () {
      const preview = yield* run(Option.none())

      expect(Option.getOrThrow(preview)).toMatchObject({
        favoriteQuestionCount: 30,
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
