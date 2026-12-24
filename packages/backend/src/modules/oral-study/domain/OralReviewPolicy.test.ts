import { describe, expect, it } from '@effect/vitest'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { againRating, goodRating, hardRating } from '@inzpro/domain/modules/learning/review'
import { DateTime, Effect, Option, Schema } from 'effect'
import { ReviewScheduler } from '~backend/modules/learning/public.js'

import * as StudyFixtures from '../testing/StudyFixtures.js'
import * as OralReviewPolicy from './OralReviewPolicy.js'

const { SelfAssessment, QuizAnswer } = OralReviewPolicy.ReviewEvent

const questionId = OralQuestionId.make(StudyFixtures.uuid(101))

const replay = Effect.fnUntraced(function* (events: ReadonlyArray<OralReviewPolicy.ReviewEvent>) {
  const reviewScheduler = yield* ReviewScheduler

  return OralReviewPolicy.replayReviews(events, (card, rating, at) =>
    reviewScheduler.review(questionId, card, rating, at),
  )
})

const assessment = (at: string, selfAssessment: 'hard' | 'medium' | 'easy' = 'easy') =>
  SelfAssessment({ selfAssessment, answeredAt: DateTime.makeUnsafe(at) })

const quiz = (at: string, isCorrect: boolean) =>
  QuizAnswer({ isCorrect, answeredAt: DateTime.makeUnsafe(at) })

const Answer = Schema.Struct({
  minute: Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 20_000 })),
  selfAssessment: Schema.Literals(['hard', 'medium', 'easy']),
})

describe('OralReviewPolicy', () => {
  it.each([
    ['hard on the first answer of the day', 'hard', true, Option.some(againRating)],
    ['hard after an answer of the day', 'hard', false, Option.some(againRating)],
    ['medium first', 'medium', true, Option.some(hardRating)],
    ['easy first', 'easy', true, Option.some(goodRating)],
    ['easy later that day', 'easy', false, Option.none()],
    ['medium later that day', 'medium', false, Option.none()],
  ] as const)('rates %s', (_, selfAssessment, isFirstAnswerOfStudyDay, rating) => {
    expect(
      OralReviewPolicy.selfAssessmentRating({ selfAssessment, isFirstAnswerOfStudyDay }),
    ).toEqual(rating)
  })

  it('rates only a wrong quiz answer', () => {
    expect(OralReviewPolicy.quizAnswerRating(false)).toEqual(Option.some(againRating))
    expect(OralReviewPolicy.quizAnswerRating(true)).toEqual(Option.none())
  })

  it.layer(ReviewScheduler.layer)('replaying a history', replayed => {
    replayed.effect('gives the golden review card', () =>
      Effect.gen(function* () {
        const card = Option.getOrThrow(
          yield* replay([
            assessment('2027-01-04T10:00:00.000Z', 'medium'),
            assessment('2027-01-06T10:00:00.000Z', 'easy'),
            quiz('2027-01-06T11:00:00.000Z', false),
            assessment('2027-01-08T10:00:00.000Z', 'hard'),
          ]),
        )

        expect({
          dueAt: DateTime.formatIso(card.dueAt),
          reps: card.reps,
          lapses: card.lapses,
          stability: card.stability.toFixed(4),
          difficulty: card.difficulty.toFixed(4),
        }).toMatchInlineSnapshot(`
          {
            "difficulty": "9.7111",
            "dueAt": "2027-01-08T10:10:00.000Z",
            "lapses": 1,
            "reps": 4,
            "stability": "0.6913",
          }
        `)
      }),
    )

    replayed.effect('leaves no card without a rating answer', () =>
      Effect.gen(function* () {
        expect(yield* replay([])).toEqual(Option.none())
        expect(yield* replay([quiz('2027-01-04T10:00:00.000Z', true)])).toEqual(Option.none())
      }),
    )

    replayed.effect('lets only the first assessment of a Warsaw study day rate a success', () =>
      Effect.gen(function* () {
        const first = assessment('2027-01-04T23:30:00.000Z')
        const sameDay = assessment('2027-01-05T10:00:00.000Z')
        const nextDay = assessment('2027-01-05T23:30:00.000Z')

        expect(yield* replay([first, sameDay])).toEqual(yield* replay([first]))
        expect(yield* replay([first, nextDay])).not.toEqual(yield* replay([first]))
      }),
    )

    replayed.effect('does not let a quiz answer use up the study day', () =>
      Effect.gen(function* () {
        const events = [
          quiz('2027-01-04T09:00:00.000Z', false),
          assessment('2027-01-04T10:00:00.000Z'),
        ]

        expect(yield* replay(events)).toMatchObject(Option.some({ reps: 2 }))
      }),
    )

    replayed.effect.prop(
      'gives the same card whatever order the events are read in',
      [Schema.Array(Answer)],
      ([answers]) =>
        Effect.gen(function* () {
          const events = answers.slice(0, 12).map(({ minute, selfAssessment }, index) =>
            SelfAssessment({
              selfAssessment,
              answeredAt: DateTime.add(StudyFixtures.openedAt, {
                milliseconds: minute * 60_000 + index,
              }),
            }),
          )

          expect(yield* replay(events.toReversed())).toEqual(yield* replay(events))
        }),
    )
  })
})
