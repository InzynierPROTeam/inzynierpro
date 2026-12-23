import { describe, expect, it } from '@effect/vitest'
import {
  againRating,
  goodRating,
  hardRating,
  LearningEventId,
} from '@inzpro/domain/modules/learning/review'
import { DateTime, Effect, Option, Schema } from 'effect'
import { ReviewScheduler } from '~backend/modules/learning/public.js'

import * as StudyFixtures from '../testing/StudyFixtures.js'
import * as WrittenReviewPolicy from './WrittenReviewPolicy.js'

const opened = Option.some(StudyFixtures.openedAt)

const eventIdOf = (index: number) => LearningEventId.make(StudyFixtures.uuid(500 + index))

const event = (
  index: number,
  answeredAt: string,
  isCorrect = true,
  assistance: WrittenReviewPolicy.AssistanceLevel = 'none',
): WrittenReviewPolicy.ReviewEvent => ({
  id: eventIdOf(index),
  answeredAt: DateTime.makeUnsafe(answeredAt),
  isCorrect,
  assistance,
})

const scheduled = Effect.map(
  ReviewScheduler,
  (reviewScheduler): WrittenReviewPolicy.ScheduleReview =>
    (card, rating, at) =>
      reviewScheduler.review(StudyFixtures.questionIdOf(1), card, rating, at),
)

const replay = (events: ReadonlyArray<WrittenReviewPolicy.ReviewEvent>) =>
  Effect.map(scheduled, schedule => WrittenReviewPolicy.replayReviews(events, schedule))

const history = [
  event(1, '2027-01-04T09:00:00.000Z', true, 'explanation'),
  event(2, '2027-01-04T09:05:00.000Z'),
  event(3, '2027-01-05T09:00:00.000Z', true, 'note'),
  event(4, '2027-01-12T09:00:00.000Z'),
  event(5, '2027-01-12T18:00:00.000Z', false),
  event(6, '2027-01-20T09:00:00.000Z', true, 'explanation'),
]

const firstOfTheDay = {
  assistance: 'none',
  isNewCard: false,
  isFirstAnswerOfStudyDay: true,
  isOlderThanReview: false,
} as const

const ratingCases = [
  ['an independent correct answer', { isCorrect: true }, Option.some(goodRating)],
  [
    'a correct answer after the note',
    { isCorrect: true, assistance: 'note' },
    Option.some(hardRating),
  ],
  [
    'a new card after the explanation',
    { isCorrect: true, assistance: 'explanation', isNewCard: true },
    Option.some(againRating),
  ],
  [
    'a known card after the explanation',
    { isCorrect: true, assistance: 'explanation' },
    Option.none(),
  ],
  [
    'a wrong answer after the explanation',
    { isCorrect: false, assistance: 'explanation' },
    Option.some(againRating),
  ],
  [
    'a later correct answer of the day',
    { isCorrect: true, isFirstAnswerOfStudyDay: false },
    Option.none(),
  ],
  [
    'a later wrong answer of the day',
    { isCorrect: false, isFirstAnswerOfStudyDay: false },
    Option.some(againRating),
  ],
  [
    'a correct answer older than the last review',
    { isCorrect: true, isOlderThanReview: true },
    Option.none(),
  ],
  [
    'a wrong answer older than the last review',
    { isCorrect: false, isOlderThanReview: true },
    Option.some(againRating),
  ],
] as const

const Answer = Schema.Struct({
  minute: Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 20_000 })),
  isCorrect: Schema.Boolean,
  assistance: WrittenReviewPolicy.AssistanceLevel,
})

const eventsOf = (answers: ReadonlyArray<typeof Answer.Type>) =>
  answers.slice(0, 12).map(({ minute, isCorrect, assistance }, index) => ({
    id: eventIdOf(index),
    answeredAt: DateTime.add(StudyFixtures.openedAt, { minutes: minute }),
    isCorrect,
    assistance,
  }))

describe('WrittenReviewPolicy', () => {
  it.each([
    ['nothing', Option.none(), Option.none(), 'none'],
    ['the note', Option.none(), opened, 'note'],
    ['the explanation and the note', opened, opened, 'explanation'],
  ] as const)(
    'reads the assistance after opening %s',
    (_, explanationOpenedAt, noteOpenedAt, level) => {
      expect(WrittenReviewPolicy.answerAssistance({ explanationOpenedAt, noteOpenedAt })).toBe(
        level,
      )
    },
  )

  it.each(ratingCases)('rates %s', (_, answer, rating) => {
    expect(WrittenReviewPolicy.writtenReviewRating({ ...firstOfTheDay, ...answer })).toEqual(rating)
  })

  it.layer(ReviewScheduler.layer)('replaying a history', replayed => {
    replayed.effect('gives the golden review card', () =>
      Effect.gen(function* () {
        const projection = Option.getOrThrow(yield* replay(history))

        expect({
          learningEventId: projection.learningEventId,
          dueAt: DateTime.formatIso(projection.card.dueAt),
          state: projection.card.state,
          reps: projection.card.reps,
          lapses: projection.card.lapses,
          stability: projection.card.stability.toFixed(4),
          difficulty: projection.card.difficulty.toFixed(4),
        }).toMatchInlineSnapshot(`
          {
            "difficulty": "9.5317",
            "dueAt": "2027-01-12T18:10:00.000Z",
            "lapses": 1,
            "learningEventId": "019a0000-0000-7000-8000-000000000505",
            "reps": 4,
            "stability": "0.8832",
            "state": 3,
          }
        `)
      }),
    )

    replayed.effect('leaves no card without an answer', () =>
      Effect.gen(function* () {
        expect(yield* replay([])).toEqual(Option.none())
      }),
    )

    replayed.effect('lets only the first answer of a Warsaw study day rate a success', () =>
      Effect.gen(function* () {
        const first = event(1, '2027-01-04T23:30:00.000Z')
        const sameDay = event(2, '2027-01-05T10:00:00.000Z')
        const nextDay = event(3, '2027-01-05T23:30:00.000Z')

        expect(yield* replay([first, sameDay])).toEqual(yield* replay([first]))
        expect(yield* replay([first, nextDay])).not.toEqual(yield* replay([first]))
      }),
    )

    replayed.effect.each([
      { studied: 'the same day', studiedAt: '2027-01-04T12:00:00.000Z' },
      { studied: 'the next day', studiedAt: '2027-01-05T12:00:00.000Z' },
    ])(
      'returns a late wrong answer for review after the study of $studied it missed',
      ({ studiedAt }) =>
        Effect.gen(function* () {
          const study = event(1, studiedAt)
          const late = event(2, '2027-01-04T09:00:00.000Z', false)
          const studied = Option.getOrThrow(yield* replay([study]))
          const returned = Option.getOrThrow(yield* replay([study, late]))

          expect(returned).toMatchObject({
            learningEventId: late.id,
            card: { reps: 2, lapses: 1, lastReviewAt: Option.some(study.answeredAt) },
          })
          expect(DateTime.isLessThan(returned.card.dueAt, studied.card.dueAt)).toBe(true)
        }),
    )

    replayed.effect('keeps what newer study scheduled after a late right answer', () =>
      Effect.gen(function* () {
        const study = event(1, '2027-01-05T12:00:00.000Z')
        const late = event(2, '2027-01-04T09:00:00.000Z')

        expect(yield* replay([study, late])).toEqual(yield* replay([study]))
      }),
    )

    replayed.effect('lets later study rate a returned question by the normal rules', () =>
      Effect.gen(function* () {
        const study = event(1, '2027-01-04T12:00:00.000Z')
        const late = event(2, '2027-01-04T09:00:00.000Z', false)
        const sameDay = event(3, '2027-01-04T15:00:00.000Z')
        const nextDay = event(4, '2027-01-05T12:00:00.000Z')
        const returned = yield* replay([study, late])

        expect(yield* replay([study, late, sameDay])).toEqual(returned)
        expect(yield* replay([study, late, sameDay, nextDay])).toMatchObject(
          Option.some({ learningEventId: nextDay.id, card: { reps: 3, lapses: 1 } }),
        )
      }),
    )

    replayed.effect.prop(
      'gives the same card whatever order the events are read in, late answers included',
      [Schema.Array(Answer)],
      ([answers]) =>
        Effect.gen(function* () {
          const events = eventsOf(answers)
          const projection = yield* replay(events)

          expect(yield* replay(events.toReversed())).toEqual(projection)
          expect(yield* replay(events)).toEqual(projection)
        }),
    )
  })
})
