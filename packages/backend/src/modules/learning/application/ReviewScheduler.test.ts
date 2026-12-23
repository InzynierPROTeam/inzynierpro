import { describe, expect, layer } from '@effect/vitest'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { reviewRatings, type ReviewRating } from '@inzpro/domain/modules/learning/review'
import { DateTime, Effect, Option, Schema } from 'effect'

import type { ReviewCard } from '../domain/ReviewCard.js'
import { ReviewScheduler } from './ReviewScheduler.js'

const questionId = WrittenQuestionId.make('0190a000-0000-7000-8000-000000000001')
const start = DateTime.makeUnsafe('2027-01-04T10:00:00.000Z')

const reviewed = Effect.fnUntraced(function* (ratings: ReadonlyArray<ReviewRating>) {
  const reviewScheduler = yield* ReviewScheduler
  let card = Option.none<ReviewCard>()
  let at = start

  return ratings.map(rating => {
    const next = reviewScheduler.review(questionId, card, rating, at)
    card = Option.some(next)
    const interval = DateTime.toEpochMillis(next.dueAt) - DateTime.toEpochMillis(at)
    at = next.dueAt

    return { card: next, interval }
  })
})

describe('ReviewScheduler', () => {
  layer(ReviewScheduler.layer)(it => {
    it.effect('matches the recorded schedule of one card', () =>
      Effect.gen(function* () {
        const reviews = yield* reviewed(['good', 'good', 'good', 'again', 'hard'])

        expect(
          reviews.map(({ card }) => [
            DateTime.formatIso(card.dueAt),
            card.scheduleStatus,
            card.reps,
            card.lapses,
          ]),
        ).toMatchInlineSnapshot(`
          [
            [
              "2027-01-09T04:39:55.164Z",
              "review",
              1,
              0,
            ],
            [
              "2027-02-04T08:40:53.903Z",
              "review",
              2,
              0,
            ],
            [
              "2027-05-07T19:10:23.284Z",
              "review",
              3,
              0,
            ],
            [
              "2027-05-08T11:20:23.985Z",
              "learning",
              4,
              1,
            ],
            [
              "2027-05-10T06:29:08.528Z",
              "review",
              5,
              1,
            ],
          ]
        `)
      }),
    )

    it.effect.prop(
      'keeps the moment of the review and never schedules it in the past',
      [Schema.Array(Schema.Literals(reviewRatings)).check(Schema.isMaxLength(12))],
      ([ratings]) =>
        Effect.gen(function* () {
          const reviews = yield* reviewed(ratings)

          expect(reviews.map(({ card }) => card.reps)).toEqual(ratings.map((_, index) => index + 1))
          expect(reviews.every(({ interval }) => interval > 0)).toBe(true)
        }),
    )
  })
})
