import { describe, expect, it } from '@effect/vitest'
import { AttemptQuestionPosition } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import type { AttemptQuestion } from '../domain/AttemptQuestion.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import { settlementServices } from '../testing/SettlementStubs.js'
import * as FlagAttemptQuestionCommand from './FlagAttemptQuestionCommand.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

const first = AttemptQuestionPosition.make(1)

const flagging = Effect.fnUntraced(function* (question: AttemptQuestion, isFlagged: boolean) {
  const journal = makeJournal()
  const saved: Array<AttemptQuestion> = []

  yield* AttemptFixtures.atMinute(3)

  const flagged = yield* FlagAttemptQuestionCommand.execute({
    ...AttemptFixtures.attemptKey,
    position: first,
    isFlagged,
  }).pipe(
    Effect.provide(
      Layer.mergeAll(
        journal.transaction,
        settlementServices(journal),
        Layer.mock(MockExamAttemptRepository)({
          lock: () => Effect.succeedSome(AttemptFixtures.inProgress),
          question: () => Effect.succeedSome(question),
          saveQuestion: (_, changed) => Effect.sync(() => void saved.push(changed)),
        }),
      ),
    ),
  )

  return { flagged, saved }
})

describe('FlagAttemptQuestionCommand', () => {
  it.effect('saves the flag and leaves the version of the answer alone', () =>
    Effect.gen(function* () {
      const { flagged, saved } = yield* flagging(AttemptFixtures.unansweredQuestion, true)
      const expected = { ...AttemptFixtures.unansweredQuestion, isFlagged: true }

      expect(flagged).toEqual(expected)
      expect(saved).toEqual([expected])
    }),
  )

  it.effect('writes nothing for a flag that is already so', () =>
    Effect.gen(function* () {
      const { flagged, saved } = yield* flagging(AttemptFixtures.unansweredQuestion, false)

      expect(flagged).toEqual(AttemptFixtures.unansweredQuestion)
      expect(saved).toEqual([])
    }),
  )
})
