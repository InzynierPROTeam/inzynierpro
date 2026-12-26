import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { PersonalQuestionReader } from '../ports/PersonalQuestionReader.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import * as GetFavoritesPreviewQuery from './GetFavoritesPreviewQuery.js'

const { pathId, userId } = ApplicationFixtures

describe('GetFavoritesPreviewQuery', () => {
  const run = (documentId: Option.Option<typeof StudyFixtures.documentId>, onPath = true) =>
    GetFavoritesPreviewQuery.execute({ userId, pathId, documentId }).pipe(
      Effect.provide(
        Layer.mergeAll(
          ApplicationFixtures.assignedPath,
          Layer.mock(StudyMaterialReader)({
            pathDocument: () =>
              Effect.succeed(
                onPath ? Option.some(ApplicationFixtures.documentPool()) : Option.none(),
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
        settings: Option.some({ defaultQuestionCount: 30 }),
      })
      expect(Option.getOrThrow(preview).document).toEqual(Option.none())
    }),
  )

  it.effect('names the asked document', () =>
    Effect.gen(function* () {
      const preview = yield* run(Option.some(StudyFixtures.documentId))

      expect(Option.getOrThrow(preview).document).toEqual(
        Option.some(ApplicationFixtures.documentPool()),
      )
    }),
  )

  it.effect('has nothing for a document outside the path', () =>
    Effect.gen(function* () {
      expect(yield* run(Option.some(StudyFixtures.documentId), false)).toEqual(Option.none())
    }),
  )
})
