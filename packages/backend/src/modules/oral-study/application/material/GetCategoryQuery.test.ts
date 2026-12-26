import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import * as GetCategoryQuery from './GetCategoryQuery.js'

const { pathId, userId } = ApplicationFixtures

describe('GetCategoryQuery', () => {
  const input = { userId, pathId, categoryId: StudyFixtures.categoryId }

  const material = (found: boolean) =>
    Layer.mergeAll(
      ApplicationFixtures.assignedPath,
      Layer.mock(StudyMaterialReader)({
        learningRound: () => Effect.succeed(ApplicationFixtures.roundProgress(4, 4)),
        category: (_, __, round) =>
          Effect.succeed(
            found ? Option.some(ApplicationFixtures.categoryPool(4, round)) : Option.none(),
          ),
      }),
    )

  it.effect('counts coverage in the round that follows a completed one', () =>
    Effect.gen(function* () {
      const { category } = yield* GetCategoryQuery.execute(input).pipe(
        Effect.provide(material(true)),
      )

      expect(category.completedQuestionCount).toBe(2)
    }),
  )

  it.effect('refuses a category outside the path', () =>
    Effect.gen(function* () {
      const error = yield* GetCategoryQuery.execute(input).pipe(
        Effect.provide(material(false)),
        Effect.flip,
      )

      expect(error._tag).toBe('StudyCategoryNotFound')
    }),
  )
})
