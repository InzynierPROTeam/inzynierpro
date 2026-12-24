import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import {
  AttemptQuestionPosition,
  inProgressAttempt,
  type MockExamAttemptId,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime, Effect, Option } from 'effect'
import { catalogueTestTime } from '~backend/testing/Clock.js'
import { examRuntime, withdrawExamQuestion } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { MockExamAttemptReader } from '../../application/ports/MockExamAttemptReader.js'
import { MockExamAttemptRepository } from '../../application/ports/MockExamAttemptRepository.js'
import * as ExamScoringPolicy from '../../domain/ExamScoringPolicy.js'
import type { AttemptKey } from '../../domain/MockExamAttempt.js'
import { MockExamAttempt } from '../../domain/MockExamAttempt.js'
import * as AttemptFixtures from '../../testing/AttemptFixtures.js'
import { move } from '../../testing/MockExamAttemptRepositoryContract.js'
import {
  answer,
  finishedFrom,
  type Published,
  publishedExam,
  startedAttempt,
} from '../../testing/StoredAttempts.js'

const stranger = UserId.make(AttemptFixtures.uuid(999))

const position = (value: number) => AttemptQuestionPosition.make(value)

const after = (minutes: number) => DateTime.add(catalogueTestTime, { minutes })

const startedEarlier = (published: Published, minutes: number): Published => ({
  ...published,
  attempt: { ...published.attempt, startedAt: after(-minutes) },
})

const retryOf = (published: Published, attemptId: MockExamAttemptId): Published => ({
  ...published,
  attempt: { ...published.attempt, retryOf: Option.some(attemptId) },
})

const finish = Effect.fnUntraced(function* (key: AttemptKey) {
  const mockExamAttemptRepository = yield* MockExamAttemptRepository
  const finished = finishedFrom(Option.getOrThrow(yield* mockExamAttemptRepository.lock(key)))
  const sheet = yield* mockExamAttemptRepository.freezeAnswerSheet(finished)

  yield* mockExamAttemptRepository.finish(finished, {
    result: ExamScoringPolicy.score(finished, sheet),
    earnedXp: LearningXp.make(5),
    badges: [],
  })
})

const finishedAttempt = Effect.fnUntraced(function* (published: Published) {
  const key = yield* startedAttempt(published)

  yield* finish(key)

  return key
})

integration('SqlMockExamAttemptReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('shows the unfinished attempt with its pauses until it is finished', () =>
      Effect.gen(function* () {
        const mockExamAttemptReader = yield* MockExamAttemptReader
        const published = yield* publishedExam(1)
        const { userId, pathId } = published.attempt
        const before = yield* mockExamAttemptReader.unfinished(userId, pathId)
        const key = yield* startedAttempt(published)

        yield* move(key, 'Pause', after(1))
        yield* move(key, 'Resume', after(2))

        const running = yield* mockExamAttemptReader.unfinished(userId, pathId)

        yield* finish(key)

        expect(before).toEqual(Option.none())
        expect(Option.getOrThrow(running)).toMatchObject({
          attempt: {
            id: key.attemptId,
            closedPauses: [{ pausedAt: after(1), endedAt: after(2) }],
          },
          earnedXp: 0,
          badges: [],
          result: Option.none(),
        })
        expect(MockExamAttempt.guards.InProgress(Option.getOrThrow(running).attempt)).toBe(true)
        expect(yield* mockExamAttemptReader.unfinished(userId, pathId)).toEqual(Option.none())
      }),
    )

    it.effect('names the attempt that started last', () =>
      Effect.gen(function* () {
        const mockExamAttemptReader = yield* MockExamAttemptReader
        const published = yield* publishedExam(1)
        const { userId, pathId } = published.attempt
        const newer = yield* finishedAttempt(published)

        yield* finishedAttempt(startedEarlier(published, 5))

        expect(yield* mockExamAttemptReader.latestId(userId, pathId)).toEqual(
          Option.some(newer.attemptId),
        )
        expect(yield* mockExamAttemptReader.latestId(stranger, pathId)).toEqual(Option.none())
      }),
    )

    it.effect('details the result by section, what was answered and flagged', () =>
      Effect.gen(function* () {
        const mockExamAttemptReader = yield* MockExamAttemptReader
        const mockExamAttemptRepository = yield* MockExamAttemptRepository
        const published = yield* publishedExam(3, 2)
        const key = yield* startedAttempt(published)

        yield* answer(published, key.attemptId, ['A', 'B', null])

        const third = Option.getOrThrow(
          yield* mockExamAttemptRepository.question(key.attemptId, position(3)),
        )

        yield* mockExamAttemptRepository.saveQuestion(key.attemptId, { ...third, isFlagged: true })

        yield* finish(key)

        const details = Option.getOrThrow(yield* mockExamAttemptReader.details(key))

        yield* finishedAttempt(retryOf(published, key.attemptId))

        const section = { position: 1, name: 'Section 1', questionCount: 3 }

        expect(MockExamAttempt.guards.Finished(details.attempt)).toBe(true)
        expect(details).toMatchObject({
          attempt: { finishedAt: catalogueTestTime, retryOf: Option.none() },
          earnedXp: 5,
          blueprintPassThreshold: 2,
          hasFinishedRetry: false,
          sections: [section],
          questions: [
            { position: 1, isAnswered: true, isFlagged: false },
            { position: 2, isAnswered: true, isFlagged: false },
            { position: 3, isAnswered: false, isFlagged: true },
          ],
          result: Option.some({
            correct: 1,
            incorrect: 2,
            unanswered: 1,
            scored: 3,
            percent: 33,
            passed: Option.some(false),
            sections: [{ ...section, correct: 1 }],
          }),
        })
        expect(Option.getOrThrow(yield* mockExamAttemptReader.details(key)).hasFinishedRetry).toBe(
          true,
        )
        expect(yield* mockExamAttemptReader.retryQuestionCount(key.attemptId)).toBe(2)
      }),
    )

    it.effect('serves a question with the order of answers it was drawn with', () =>
      Effect.gen(function* () {
        const mockExamAttemptReader = yield* MockExamAttemptReader
        const published = yield* publishedExam(1)
        const key = yield* startedAttempt(published)
        const [drawn] = published.attempt.questions

        const served = yield* mockExamAttemptReader.question(key, position(1))

        expect(Option.getOrThrow(served)).toMatchObject({
          status: inProgressAttempt,
          question: {
            position: 1,
            questionId: drawn!.questionId,
            answers: drawn!.answerIds.map(id => ({ id })),
          },
        })
        expect(yield* mockExamAttemptReader.question(key, position(2))).toEqual(Option.none())
      }),
    )

    it.effect('keeps a finished result when another attempt ends after a withdrawal', () =>
      Effect.gen(function* () {
        const mockExamAttemptReader = yield* MockExamAttemptReader
        const published = yield* publishedExam(1)
        const key = yield* finishedAttempt(published)

        yield* withdrawExamQuestion(published.questions[0]!.revisionId)
        yield* finishedAttempt(yield* publishedExam(1))

        expect((yield* mockExamAttemptReader.review(key, {})).data).toMatchObject([
          { isWithdrawn: false },
        ])
      }),
    )

    it.effect('tells nothing about the attempt of another learner', () =>
      Effect.gen(function* () {
        const mockExamAttemptReader = yield* MockExamAttemptReader
        const published = yield* publishedExam(1)
        const key = { ...(yield* finishedAttempt(published)), userId: stranger }

        expect(yield* mockExamAttemptReader.details(key)).toEqual(Option.none())
        expect(yield* mockExamAttemptReader.question(key, position(1))).toEqual(Option.none())
        expect((yield* mockExamAttemptReader.review(key, {})).data).toEqual([])
        expect((yield* mockExamAttemptReader.history(stranger, key.pathId, {})).data).toEqual([])
      }),
    )

    it.effect('pages through the finished attempts, the newest first', () =>
      Effect.gen(function* () {
        const mockExamAttemptReader = yield* MockExamAttemptReader
        const published = yield* publishedExam(1)
        const { userId, pathId } = published.attempt
        const oldest = yield* finishedAttempt(startedEarlier(published, 3))
        const newest = yield* finishedAttempt(startedEarlier(published, 1))
        const middle = yield* finishedAttempt(startedEarlier(published, 2))

        yield* startedAttempt(published)

        const limit = PageLimit.make(2)
        const first = yield* mockExamAttemptReader.history(userId, pathId, { limit })

        const rest = yield* mockExamAttemptReader.history(userId, pathId, {
          limit,
          cursor: first.meta.nextCursor,
        })

        expect(first.data.map(({ attempt }) => attempt.id)).toEqual([
          newest.attemptId,
          middle.attemptId,
        ])
        expect(first.data[0]?.result).toMatchObject(Option.some({ scored: 1, unanswered: 1 }))
        expect(rest.data.map(({ attempt }) => attempt.id)).toEqual([oldest.attemptId])
        expect(rest.meta.hasMore).toBe(false)
      }),
    )

    it.effect('pages attempts started at the same moment by identifier, none lost', () =>
      Effect.gen(function* () {
        const mockExamAttemptReader = yield* MockExamAttemptReader
        const published = yield* publishedExam(1)
        const { userId, pathId } = published.attempt
        const sameMoment = startedEarlier(published, 1)
        const ids: Array<MockExamAttemptId> = []

        for (let index = 0; index < 3; index += 1) {
          ids.push((yield* finishedAttempt(sameMoment)).attemptId)
        }

        const limit = PageLimit.make(1)
        let page = yield* mockExamAttemptReader.history(userId, pathId, { limit })
        const listed = [...page.data]

        while (page.meta.hasMore) {
          page = yield* mockExamAttemptReader.history(userId, pathId, {
            limit,
            cursor: page.meta.nextCursor,
          })
          listed.push(...page.data)
        }

        expect(listed.map(({ attempt }) => attempt.id)).toEqual(ids.toSorted().toReversed())
      }),
    )

    it.effect('reveals the correct answers only after the attempt is finished', () =>
      Effect.gen(function* () {
        const mockExamAttemptReader = yield* MockExamAttemptReader
        const published = yield* publishedExam(2)
        const key = yield* startedAttempt(published)
        const running = yield* mockExamAttemptReader.review(key, {})

        yield* finish(key)

        const limit = PageLimit.make(1)
        const first = yield* mockExamAttemptReader.review(key, { limit })

        const second = yield* mockExamAttemptReader.review(key, {
          limit,
          cursor: first.meta.nextCursor,
        })

        const correct = published.questions.map(
          question => question.answers.find(option => option.isCorrect)!.id,
        )

        expect(running.data).toEqual([])
        expect([...first.data, ...second.data]).toMatchObject(
          correct.map((correctAnswerId, index) => ({
            position: index + 1,
            correctAnswerId,
            explanation: paragraphs('Because A'),
          })),
        )
        expect(second.meta.hasMore).toBe(false)
      }),
    )
  })
})
