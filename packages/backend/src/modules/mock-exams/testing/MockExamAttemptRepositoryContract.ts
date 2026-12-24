import { expect, type Vitest } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  AttemptQuestionPosition,
  MockExamAttemptId,
  nextAttemptQuestionVersion,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, type Duration, Effect, Exit, Option } from 'effect'

import {
  MockExamAttemptRepository,
  type NewMockExamAttempt,
} from '../application/ports/MockExamAttemptRepository.js'
import * as AttemptClockPolicy from '../domain/AttemptClockPolicy.js'
import type { AttemptKey } from '../domain/MockExamAttempt.js'
import { MockExamAttempt } from '../domain/MockExamAttempt.js'
import * as MockExamAttemptDecider from '../domain/MockExamAttemptDecider.js'
import * as AttemptFixtures from './AttemptFixtures.js'
import type { Revision } from './InMemoryMockExamAttemptRepository.js'

export type Given = {
  readonly attempt: NewMockExamAttempt
  readonly duration: Duration.Duration
  readonly revisions: ReadonlyArray<Revision>
}

type Transition = Exclude<MockExamAttemptDecider.AttemptCommand['_tag'], 'Submit' | 'Expire'>

const stranger = UserId.make(AttemptFixtures.uuid(999))
const elsewhere = QualificationPathId.make(AttemptFixtures.uuid(998))
const nothingAt = MockExamAttemptId.make(AttemptFixtures.uuid(997))

const locked = (key: AttemptKey) =>
  MockExamAttemptRepository.use(repository => repository.lock(key))

const questionAt = (attemptId: MockExamAttemptId, position: number) =>
  MockExamAttemptRepository.use(repository =>
    repository.question(attemptId, AttemptQuestionPosition.make(position)),
  )

export const move = Effect.fnUntraced(function* (
  key: AttemptKey,
  command: Transition,
  at: DateTime.Utc,
) {
  const mockExamAttemptRepository = yield* MockExamAttemptRepository
  const attempt = yield* Effect.fromOption(yield* mockExamAttemptRepository.lock(key))

  const [event] = yield* MockExamAttemptDecider.decide(
    attempt,
    MockExamAttemptDecider.AttemptCommand.cases[command].make({ at }),
  )

  const next = MockExamAttemptDecider.evolve(attempt, event!)

  yield* mockExamAttemptRepository.save(next, event!, AttemptClockPolicy.pausesOf(next))
})

export const mockExamAttemptRepositoryContract = <E, R>(
  it: Vitest.MethodsNonLive<R | MockExamAttemptRepository>,
  given: Effect.Effect<Given, E, R | MockExamAttemptRepository>,
) => {
  const created = Effect.gen(function* () {
    const mockExamAttemptRepository = yield* MockExamAttemptRepository
    const known = yield* given
    const { userId, pathId } = known.attempt
    const attemptId = yield* mockExamAttemptRepository.create(known.attempt)

    return { ...known, key: { userId, pathId, attemptId } }
  })

  it.effect('locks a created attempt as running, for the duration of its blueprint', () =>
    Effect.gen(function* () {
      const { key, attempt, duration } = yield* created
      const { questions: _questions, status: _status, questionVersion: _, ...fields } = attempt

      expect(yield* locked(key)).toEqual(
        Option.some(
          MockExamAttempt.cases.InProgress.make({
            ...fields,
            id: key.attemptId,
            duration,
            closedPauses: [],
          }),
        ),
      )
    }),
  )

  it.effect('finds no attempt for another learner, another path or an unknown identifier', () =>
    Effect.gen(function* () {
      const { key } = yield* created

      const found = yield* Effect.forEach(
        [
          { ...key, userId: stranger },
          { ...key, pathId: elsewhere },
          { ...key, attemptId: nothingAt },
        ],
        locked,
      )

      expect(found).toEqual([Option.none(), Option.none(), Option.none()])
    }),
  )

  it.effect('refuses a second unfinished attempt of a learner on a path', () =>
    Effect.gen(function* () {
      const mockExamAttemptRepository = yield* MockExamAttemptRepository
      const { key, attempt } = yield* created
      const running = yield* locked(key)

      const second = yield* Effect.exit(mockExamAttemptRepository.create(attempt))

      expect(Exit.isFailure(second)).toBe(true)
      expect(yield* locked(key)).toEqual(running)
    }),
  )

  it.effect('keeps each saved pause, its end and the giving up', () =>
    Effect.gen(function* () {
      const { key, attempt } = yield* created
      const other = yield* created

      yield* move(other.key, 'Pause', DateTime.add(other.attempt.startedAt, { minutes: 1 }))

      const untouched = yield* locked(other.key)
      const after = (minutes: number) => DateTime.add(attempt.startedAt, { minutes })
      const stored = locked(key).pipe(Effect.map(Option.getOrThrow))

      yield* move(key, 'Pause', after(1))
      const paused = yield* stored
      yield* move(key, 'Resume', after(3))
      const resumed = yield* stored
      yield* move(key, 'Pause', after(4))
      yield* move(key, 'Abandon', after(6))
      const abandoned = yield* stored

      const firstPause = { pausedAt: after(1), endedAt: after(3) }

      expect(MockExamAttempt.guards.Paused(paused)).toBe(true)
      expect(MockExamAttempt.guards.InProgress(resumed)).toBe(true)
      expect(MockExamAttempt.guards.Abandoned(abandoned)).toBe(true)
      expect(paused).toMatchObject({ pausedAt: after(1), closedPauses: [] })
      expect(resumed).toMatchObject({ closedPauses: [firstPause] })
      expect(abandoned).toMatchObject({
        abandonedAt: after(6),
        closedPauses: [firstPause, { pausedAt: after(4), endedAt: after(6) }],
      })
      expect(yield* locked(other.key)).toEqual(untouched)
    }),
  )

  it.effect('serves each question with its answers in the drawn order, still unanswered', () =>
    Effect.gen(function* () {
      const { key, attempt, revisions } = yield* created

      const served = yield* Effect.forEach(attempt.questions, (_, index) =>
        questionAt(key.attemptId, index + 1),
      )

      expect(served).toEqual(
        attempt.questions.map(({ answerIds, ...question }, index) =>
          Option.some({
            ...question,
            position: index + 1,
            body: revisions[index]!.body,
            answers: answerIds.map(id => revisions[index]!.answers.find(a => a.id === id)),
            isWithdrawn: false,
            selectedAnswerId: Option.none(),
            answeredAt: Option.none(),
            isFlagged: false,
            version: attempt.questionVersion,
          }),
        ),
      )
      expect(yield* questionAt(key.attemptId, attempt.questions.length + 1)).toEqual(Option.none())
    }),
  )

  it.effect('saves the choice, flag and version of one question and no other', () =>
    Effect.gen(function* () {
      const mockExamAttemptRepository = yield* MockExamAttemptRepository
      const { key, attempt } = yield* created
      const other = yield* created
      const before = Option.getOrThrow(yield* questionAt(key.attemptId, 1))
      const untouched = yield* questionAt(key.attemptId, 2)
      const elsewhereAt = yield* questionAt(other.key.attemptId, 1)

      const saved = {
        ...before,
        selectedAnswerId: Option.some(before.answers[0]!.id),
        answeredAt: Option.some(DateTime.add(attempt.startedAt, { minutes: 1 })),
        isFlagged: true,
        version: nextAttemptQuestionVersion(before.version),
      }

      yield* mockExamAttemptRepository.saveQuestion(key.attemptId, saved)

      expect(yield* questionAt(key.attemptId, 1)).toEqual(Option.some(saved))
      expect(yield* questionAt(key.attemptId, 2)).toEqual(untouched)
      expect(yield* questionAt(other.key.attemptId, 1)).toEqual(elsewhereAt)
    }),
  )
}
