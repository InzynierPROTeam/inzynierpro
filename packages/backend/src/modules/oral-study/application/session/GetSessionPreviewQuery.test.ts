import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import * as GetSessionPreviewQuery from './GetSessionPreviewQuery.js'

const { pathId, userId } = ApplicationFixtures

describe('GetSessionPreviewQuery', () => {
  it.effect('previews the asked category', () =>
    Effect.gen(function* () {
      const preview = yield* GetSessionPreviewQuery.execute({
        userId,
        pathId,
        categoryId: Option.some(StudyFixtures.categoryId),
        fromCategoryId: Option.none(),
        questionScope: 'path',
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            ApplicationFixtures.assignedPath,
            Layer.mock(StudyMaterialReader)({
              groups: () => Effect.succeed([]),
              learningRound: () => Effect.succeed(ApplicationFixtures.roundProgress()),
              category: () => Effect.succeedSome(ApplicationFixtures.categoryPool(8, 0)),
            }),
          ),
        ),
      )

      expect(Option.getOrThrow(preview).category.availableQuestionCount).toBe(8)
    }),
  )
})
