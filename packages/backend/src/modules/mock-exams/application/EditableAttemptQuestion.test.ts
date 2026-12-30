import { describe, expect, it } from '@effect/vitest'
import { AttemptQuestionPosition } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import type { AttemptQuestion } from '../domain/AttemptQuestion.js'
import type { MockExamAttempt } from '../domain/MockExamAttempt.js'
import { AttemptExpired, MockExamAttemptPaused } from '../domain/MockExamErrors.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as LearnerPathFixtures from '../testing/LearnerPathFixtures.js'
import { lockEditableQuestion } from './EditableAttemptQuestion.js'
import { AttemptQuestionNotFound } from './MockExamApplicationErrors.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

const locking = Effect.fnUntraced(function* (
  attempt: Option.Option<MockExamAttempt>,
  question: Option.Option<AttemptQuestion>,
  minute: number = 3,
) {
  const journal = makeJournal()

  yield* AttemptFixtures.atMinute(minute)

  const outcome = yield* lockEditableQuestion(
    AttemptFixtures.attemptKey,
    AttemptQuestionPosition.make(1),
  ).pipe(
    Effect.provide(
      Layer.merge(
        LearnerPathFixtures.lockableAccess(journal),
        Layer.mock(MockExamAttemptRepository)({
          lock: () => journal.note('lock attempt').pipe(Effect.as(attempt)),
          question: () => journal.note('read question').pipe(Effect.as(question)),
        }),
      ),
    ),
    Effect.result,
  )

  return { outcome, entries: journal.entries }
})

const stored = Option.some(AttemptFixtures.unansweredQuestion)

describe('EditableAttemptQuestion', () => {
  it.effect('reads the question under the locks of its path and attempt', () =>
    Effect.gen(function* () {
      const { outcome, entries } = yield* locking(Option.some(AttemptFixtures.inProgress), stored)

      expect(outcome).toMatchObject({ success: AttemptFixtures.unansweredQuestion })
      expect(entries).toEqual(['lock assignment', 'lock attempt', 'read question'])
    }),
  )

  it.effect.each([
    { missing: 'attempt', attempt: Option.none(), question: stored },
    {
      missing: 'question',
      attempt: Option.some(AttemptFixtures.inProgress),
      question: Option.none(),
    },
  ])('reports a missing $missing as a missing question', ({ attempt, question }) =>
    Effect.gen(function* () {
      const { outcome } = yield* locking(attempt, question)

      expect(outcome).toMatchObject({ failure: new AttemptQuestionNotFound() })
    }),
  )

  it.effect.each([
    {
      state: 'paused',
      attempt: AttemptFixtures.pausedAt(2),
      minute: 3,
      refusal: new MockExamAttemptPaused(),
    },
    {
      state: 'due',
      attempt: AttemptFixtures.inProgress,
      minute: 10,
      refusal: new AttemptExpired(),
    },
  ])('refuses a $state attempt before reading the question', ({ attempt, minute, refusal }) =>
    Effect.gen(function* () {
      const { outcome, entries } = yield* locking(Option.some(attempt), stored, minute)

      expect(outcome).toMatchObject({ failure: refusal })
      expect(entries).not.toContain('read question')
    }),
  )
})
