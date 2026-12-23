import { describe, expect, it } from '@effect/vitest'
import { nextAttemptQuestionVersion } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Effect, Option, Result, Schema } from 'effect'

import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as AttemptDraftPolicy from './AttemptDraftPolicy.js'
import {
  AttemptExpired,
  AttemptQuestionConflict,
  AttemptQuestionWithdrawn,
  InvalidAttemptAnswer,
  MockExamAttemptNotInProgress,
  MockExamAttemptPaused,
} from './MockExamErrors.js'

const at = AttemptFixtures.minutesIn(3)
const { version } = AttemptFixtures.unansweredQuestion
const nextVersion = nextAttemptQuestionVersion(version)

const answered = {
  ...AttemptFixtures.unansweredQuestion,
  selectedAnswerId: Option.some(AttemptFixtures.answerId(1)),
  answeredAt: Option.some(at),
  version: nextVersion,
}

const Choices = Schema.Array(
  Schema.Struct({ choice: Schema.Literals([1, 2]), isStale: Schema.Boolean }),
)

describe('AttemptDraftPolicy', () => {
  it.effect.prop(
    'moves the version once for each change of choice and never over a newer one',
    [Choices],
    ([choices]) =>
      Effect.gen(function* () {
        let question = AttemptFixtures.unansweredQuestion
        let expectedVersion: number = version
        let selected = Option.none<number>()

        for (const { choice, isStale } of choices) {
          const outcome = yield* Effect.result(
            AttemptDraftPolicy.changeAnswer(question, {
              answerId: AttemptFixtures.answerId(choice),
              expectedVersion: isStale ? version : question.version,
              at,
            }),
          )

          const isRepeat = Option.contains(selected, choice)
          const isRefused = !isRepeat && isStale && question.version !== version

          expect(Result.isFailure(outcome)).toBe(isRefused)

          if (!isRepeat && !isRefused) {
            expectedVersion += 1
            selected = Option.some(choice)
          }

          question = Result.match(outcome, {
            onFailure: () => question,
            onSuccess: Option.getOrElse(() => question),
          })
        }

        expect(question.version).toBe(expectedVersion)
        expect(question.selectedAnswerId).toEqual(Option.map(selected, AttemptFixtures.answerId))
      }),
  )

  it.effect.each([
    { state: 'running', attempt: AttemptFixtures.inProgress, now: at, expected: Result.void },
    {
      state: 'due',
      attempt: AttemptFixtures.inProgress,
      now: AttemptFixtures.minutesIn(10),
      expected: Result.fail(new AttemptExpired()),
    },
    {
      state: 'paused',
      attempt: AttemptFixtures.pausedAt(2),
      now: at,
      expected: Result.fail(new MockExamAttemptPaused()),
    },
    {
      state: 'finished',
      attempt: AttemptFixtures.finished,
      now: at,
      expected: Result.fail(new MockExamAttemptNotInProgress()),
    },
    {
      state: 'abandoned',
      attempt: AttemptFixtures.abandoned,
      now: at,
      expected: Result.fail(new MockExamAttemptNotInProgress()),
    },
  ])('lets drafts change only a running attempt: $state', ({ attempt, now, expected }) =>
    Effect.gen(function* () {
      expect(yield* Effect.result(AttemptDraftPolicy.requireEditable(attempt, now))).toEqual(
        expected,
      )
    }),
  )

  it.effect('saves an answer with the moment it was given under the next version', () =>
    Effect.gen(function* () {
      const changed = yield* AttemptDraftPolicy.changeAnswer(AttemptFixtures.unansweredQuestion, {
        answerId: AttemptFixtures.answerId(1),
        expectedVersion: version,
        at,
      })

      expect(changed).toEqual(Option.some(answered))
    }),
  )

  it.effect('accepts an answer the question already has, whatever version it names', () =>
    Effect.gen(function* () {
      const repeated = yield* AttemptDraftPolicy.changeAnswer(answered, {
        answerId: AttemptFixtures.answerId(1),
        expectedVersion: version,
        at: AttemptFixtures.minutesIn(4),
      })

      expect(repeated).toEqual(Option.none())
    }),
  )

  it.effect.each([
    {
      refused: 'a stale version',
      question: answered,
      chosen: AttemptFixtures.answerId(2),
      expected: new AttemptQuestionConflict({ current: answered }),
    },
    {
      refused: 'an answer of another question',
      question: AttemptFixtures.unansweredQuestion,
      chosen: AttemptFixtures.answerId(9),
      expected: new InvalidAttemptAnswer(),
    },
    {
      refused: 'a withdrawn question',
      question: { ...AttemptFixtures.unansweredQuestion, isWithdrawn: true },
      chosen: AttemptFixtures.answerId(1),
      expected: new AttemptQuestionWithdrawn(),
    },
  ])('refuses $refused', ({ question, chosen, expected }) =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        AttemptDraftPolicy.changeAnswer(question, {
          answerId: chosen,
          expectedVersion: version,
          at,
        }),
      )

      expect(failure).toEqual(expected)
    }),
  )

  it('sets the flag without moving the version, so no answer turns stale', () => {
    expect(AttemptDraftPolicy.changeFlag(answered, true)).toEqual(
      Option.some({ ...answered, isFlagged: true }),
    )
    expect(AttemptDraftPolicy.changeFlag(answered, false)).toEqual(Option.none())
  })
})
