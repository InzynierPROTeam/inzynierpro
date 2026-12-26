import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import * as GetCategoryQuestionsQuery from './GetCategoryQuestionsQuery.js'

const { pathId, userId } = ApplicationFixtures

describe('GetCategoryQuestionsQuery', () => {
  const input = {
    userId,
    pathId,
    categoryId: StudyFixtures.categoryId,
    page: ApplicationFixtures.page,
  }

  const reading = (asked: Array<unknown>) =>
    Layer.mock(StudyMaterialReader)({
      categoryQuestions: (learner, path, categoryId, page) =>
        Effect.sync(() => {
          asked.push({ userId: learner, pathId: path, categoryId, page })

          return ApplicationFixtures.emptyPage
        }),
    })

  it.effect('reads for this learner and path in the asked scope', () =>
    Effect.gen(function* () {
      const asked: Array<unknown> = []

      const found = yield* GetCategoryQuestionsQuery.execute(input).pipe(
        Effect.provide(Layer.mergeAll(ApplicationFixtures.assignedPath, reading(asked))),
      )

      expect(found).toEqual(ApplicationFixtures.emptyPage)
      expect(asked).toEqual([input])
    }),
  )

  it.effect('refuses a path the learner does not have before reading anything', () =>
    Effect.gen(function* () {
      const asked: Array<unknown> = []

      const error = yield* GetCategoryQuestionsQuery.execute(input).pipe(
        Effect.provide(Layer.mergeAll(ApplicationFixtures.unassignedPath, reading(asked))),
        Effect.flip,
      )

      expect(error._tag).toBe('PathPermissionDenied')
      expect(asked).toEqual([])
    }),
  )
})
