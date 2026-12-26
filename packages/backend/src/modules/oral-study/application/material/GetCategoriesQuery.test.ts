import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import * as GetCategoriesQuery from './GetCategoriesQuery.js'

const { pathId, userId } = ApplicationFixtures

describe('GetCategoriesQuery', () => {
  const input = { userId, pathId, page: ApplicationFixtures.page }

  it.effect('lists categories with the coverage of the current round', () =>
    Effect.gen(function* () {
      const rounds: Array<number> = []

      const found = yield* GetCategoriesQuery.execute(input).pipe(
        Effect.provide(
          Layer.mergeAll(
            ApplicationFixtures.assignedPath,
            Layer.mock(StudyMaterialReader)({
              learningRound: () => Effect.succeed(ApplicationFixtures.roundProgress(4, 4)),
              categories: (_, __, round) =>
                Effect.sync(() => {
                  rounds.push(round)

                  return ApplicationFixtures.emptyPage
                }),
            }),
          ),
        ),
      )

      expect(found).toEqual(ApplicationFixtures.emptyPage)
      expect(rounds).toEqual([2])
    }),
  )

  it.effect('refuses a path the learner does not have before reading anything', () =>
    Effect.gen(function* () {
      const error = yield* GetCategoriesQuery.execute(input).pipe(
        Effect.provide(
          Layer.mergeAll(ApplicationFixtures.unassignedPath, Layer.mock(StudyMaterialReader)({})),
        ),
        Effect.flip,
      )

      expect(error._tag).toBe('PathPermissionDenied')
    }),
  )
})
