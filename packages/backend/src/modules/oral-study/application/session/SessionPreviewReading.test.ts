import { describe, expect, it } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { Effect, Layer, Option } from 'effect'

import * as OralQuestionScopePolicy from '../../domain/OralQuestionScopePolicy.js'
import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import { readSessionPreview } from './SessionPreviewReading.js'

const { pathId, userId } = ApplicationFixtures

const selection = {
  filter: OralQuestionScopePolicy.wholePathFilter,
  districtChamberId: Option.none(),
}

describe('SessionPreviewReading', () => {
  it.effect.each([
    ['without a chosen chamber', Option.none(), Option.none()],
    [
      'with the count of the chosen chamber',
      Option.some(DistrictChamberId.make(StudyFixtures.uuid(5))),
      Option.some(ApplicationFixtures.count(7)),
    ],
  ] as const)('previews the asked category %s', ([, districtChamberId, reported]) =>
    Effect.gen(function* () {
      const preview = yield* readSessionPreview(
        userId,
        pathId,
        Option.some(StudyFixtures.categoryId),
        Option.none(),
        { ...selection, districtChamberId },
      ).pipe(
        Effect.provide(
          Layer.mock(StudyMaterialReader)({
            groups: () => Effect.succeed([]),
            learningRound: () => Effect.succeed(ApplicationFixtures.roundProgress()),
            category: (_, __, ___, ____, reportedIn) =>
              Effect.succeedSome(
                ApplicationFixtures.categoryPool(Option.isSome(reportedIn) ? 7 : 40, 0),
              ),
          }),
        ),
      )

      expect(Option.getOrThrow(preview)).toMatchObject({
        qualificationPathId: pathId,
        category: { availableQuestionCount: 40 },
        settings: { defaultQuestionCount: 10 },
        reportedInMyChamberQuestionCount: reported,
      })
    }),
  )

  it.effect('moves past the start category when the round has just completed', () =>
    Effect.gen(function* () {
      const asked: Array<unknown> = []

      const preview = yield* readSessionPreview(
        userId,
        pathId,
        Option.none(),
        Option.some(StudyFixtures.categoryId),
        selection,
      ).pipe(
        Effect.provide(
          Layer.mock(StudyMaterialReader)({
            learningRound: () => Effect.succeed(ApplicationFixtures.roundProgress(4, 4)),
            nextCategory: (_, __, continuation) =>
              Effect.sync(() => {
                asked.push(continuation)

                return Option.none()
              }),
          }),
        ),
      )

      expect(Option.isNone(preview)).toBe(true)
      expect(asked).toEqual([
        {
          round: 2,
          fromCategoryId: Option.some(StudyFixtures.categoryId),
          skipsStartCategory: true,
        },
      ])
    }),
  )
})
