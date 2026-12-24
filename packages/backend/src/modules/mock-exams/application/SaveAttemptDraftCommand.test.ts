import { describe, expect, it } from '@effect/vitest'
import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  AttemptQuestionPosition,
  nextAttemptQuestionVersion,
  timeExpiredAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { AttemptQuestionConflict, MockExamAttemptNotInProgress } from '../domain/MockExamErrors.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as InMemoryMockExamAttemptRepository from '../testing/InMemoryMockExamAttemptRepository.js'
import * as NewAttemptFixtures from '../testing/NewAttemptFixtures.js'
import { attemptRuntime, settlementServices } from '../testing/SettlementStubs.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'
import * as SaveAttemptDraftCommand from './SaveAttemptDraftCommand.js'

const { attempt, duration, revisions } = NewAttemptFixtures.newAttempt()

const content = {
  duration,
  revisions: new Map<QuestionRevisionId, InMemoryMockExamAttemptRepository.Revision>(
    attempt.questions.map((question, index) => [question.questionRevisionId, revisions[index]!]),
  ),
}

const first = AttemptQuestionPosition.make(1)
const [chosen, other] = revisions[0]!.answers

const startedExam = Effect.gen(function* () {
  const mockExamAttemptRepository = yield* MockExamAttemptRepository
  const attemptId = yield* mockExamAttemptRepository.create(attempt)
  const key = { userId: attempt.userId, pathId: attempt.pathId, attemptId }
  const question = Option.getOrThrow(yield* mockExamAttemptRepository.question(attemptId, first))

  const stored = mockExamAttemptRepository
    .question(attemptId, first)
    .pipe(Effect.map(Option.getOrThrow))

  const choose = (answerId: QuestionAnswerId, expectedVersion = question.version) =>
    SaveAttemptDraftCommand.execute({ ...key, position: first, answerId, expectedVersion })

  return { question, stored, choose }
})

const withMemory = () => {
  const journal = makeJournal()

  return Layer.mergeAll(
    journal.transaction,
    settlementServices(journal),
    InMemoryMockExamAttemptRepository.layer(content),
  )
}

describe('SaveAttemptDraftCommand', () => {
  it.effect('saves the choice with the moment it was made, under the next version', () =>
    Effect.gen(function* () {
      const { question, stored, choose } = yield* startedExam

      yield* AttemptFixtures.atMinute(2)

      const saved = yield* choose(chosen!.id)

      expect(saved).toEqual({
        ...question,
        selectedAnswerId: Option.some(chosen!.id),
        answeredAt: Option.some(AttemptFixtures.minutesIn(2)),
        version: nextAttemptQuestionVersion(question.version),
      })
      expect(yield* stored).toEqual(saved)
    }).pipe(Effect.provide(withMemory())),
  )

  it.effect('refuses another choice made against the version already replaced', () =>
    Effect.gen(function* () {
      const { stored, choose } = yield* startedExam

      yield* AttemptFixtures.atMinute(2)

      const saved = yield* choose(chosen!.id)
      const failure = yield* Effect.flip(choose(other!.id))

      expect(failure).toEqual(new AttemptQuestionConflict({ current: saved }))
      expect(yield* stored).toEqual(saved)
    }).pipe(Effect.provide(withMemory())),
  )

  it.effect('answers a repeated choice with what is stored, whatever version it names', () =>
    Effect.gen(function* () {
      const { stored, choose } = yield* startedExam

      yield* AttemptFixtures.atMinute(2)

      const saved = yield* choose(chosen!.id)

      yield* AttemptFixtures.atMinute(3)

      expect(yield* choose(chosen!.id)).toEqual(saved)
      expect(yield* stored).toEqual(saved)
    }).pipe(Effect.provide(withMemory())),
  )

  it.effect('finishes an expired attempt instead of saving, then refuses', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      yield* AttemptFixtures.atMinute(10)

      const failure = yield* Effect.flip(
        SaveAttemptDraftCommand.execute({
          ...AttemptFixtures.attemptKey,
          position: first,
          answerId: chosen!.id,
          expectedVersion: AttemptFixtures.unansweredQuestion.version,
        }),
      )

      expect(failure).toEqual(new MockExamAttemptNotInProgress())
      expect(journal.entries.slice(-2)).toEqual([`finish ${timeExpiredAttempt}`, 'commit'])
    }).pipe(Effect.provide(attemptRuntime(journal, AttemptFixtures.inProgress)))
  })
})
