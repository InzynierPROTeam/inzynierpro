import { expect, layer } from '@effect/vitest'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { DateTime, Effect, Exit, Option } from 'effect'

import { MockExamAttemptRepository } from '../application/ports/MockExamAttemptRepository.js'
import * as AttemptClockPolicy from '../domain/AttemptClockPolicy.js'
import * as MockExamAttemptDecider from '../domain/MockExamAttemptDecider.js'
import * as InMemoryMockExamAttemptRepository from './InMemoryMockExamAttemptRepository.js'
import { mockExamAttemptRepositoryContract } from './MockExamAttemptRepositoryContract.js'
import * as NewAttemptFixtures from './NewAttemptFixtures.js'

const known = NewAttemptFixtures.newAttempt()

const revisions = new Map<QuestionRevisionId, InMemoryMockExamAttemptRepository.Revision>(
  known.attempt.questions.map((question, index) => [
    question.questionRevisionId,
    known.revisions[index]!,
  ]),
)

layer(InMemoryMockExamAttemptRepository.layer({ duration: known.duration, revisions }))(
  'InMemoryMockExamAttemptRepository',
  it => {
    mockExamAttemptRepositoryContract(it, Effect.succeed(known))

    it.effect('refuses to save an attempt that does not follow from the event', () =>
      Effect.gen(function* () {
        const mockExamAttemptRepository = yield* MockExamAttemptRepository
        const { userId, pathId, startedAt } = known.attempt
        const attemptId = yield* mockExamAttemptRepository.create(known.attempt)
        const key = { userId, pathId, attemptId }
        const running = Option.getOrThrow(yield* mockExamAttemptRepository.lock(key))
        const pausedAt = DateTime.add(startedAt, { minutes: 1 })

        const saved = yield* Effect.exit(
          mockExamAttemptRepository.save(
            running,
            MockExamAttemptDecider.AttemptEvent.cases.AttemptPaused.make({ pausedAt }),
            AttemptClockPolicy.pausesOf(running),
          ),
        )

        expect(Exit.hasDies(saved)).toBe(true)
        expect(yield* mockExamAttemptRepository.lock(key)).toEqual(Option.some(running))
      }),
    )
  },
)
