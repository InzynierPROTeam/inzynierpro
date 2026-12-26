import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { PersonalQuestionReader } from '../ports/PersonalQuestionReader.js'
import * as GetFavoriteQuestionsQuery from './GetFavoriteQuestionsQuery.js'

const { pathId, userId } = ApplicationFixtures

describe('GetFavoriteQuestionsQuery', () => {
  const input = {
    userId,
    pathId,
    documentId: Option.some(StudyFixtures.documentId),
    page: ApplicationFixtures.page,
  }

  const reading = (asked: Array<unknown>) =>
    Layer.mock(PersonalQuestionReader)({
      favorites: (learner, path, documentId, page) =>
        Effect.sync(() => {
          asked.push({ userId: learner, pathId: path, documentId, page })

          return ApplicationFixtures.emptyPage
        }),
    })

  it.effect('reads for this learner and path in the asked scope', () =>
    Effect.gen(function* () {
      const asked: Array<unknown> = []

      const found = yield* GetFavoriteQuestionsQuery.execute(input).pipe(
        Effect.provide(Layer.mergeAll(ApplicationFixtures.assignedPath, reading(asked))),
      )

      expect(found).toEqual(ApplicationFixtures.emptyPage)
      expect(asked).toEqual([input])
    }),
  )

  it.effect('refuses a path the learner does not have before reading anything', () =>
    Effect.gen(function* () {
      const asked: Array<unknown> = []

      const error = yield* GetFavoriteQuestionsQuery.execute(input).pipe(
        Effect.provide(Layer.mergeAll(ApplicationFixtures.unassignedPath, reading(asked))),
        Effect.flip,
      )

      expect(error._tag).toBe('PathPermissionDenied')
      expect(asked).toEqual([])
    }),
  )
})
