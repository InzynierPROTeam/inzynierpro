import type { UserId } from '@inzpro/domain/modules/identity/user'
import { noExamBlueprint } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  anotherAttemptInProgress,
  finishedAttempt,
  noRetryQuestions,
  type MockExamAttemptId,
  inProgressAttempt,
  initialAttemptQuestionVersion,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { UserLockService } from '~api/modules/identity/application/user-lock.service.js'
import { scheduleAttemptDeadline } from '~api/modules/mock-exams/application/attempt-deadline.job.js'
import { AttemptEndingService } from '~api/modules/mock-exams/application/attempt-ending.service.js'
import { MockExamReader } from '~api/modules/mock-exams/application/mock-exam.reader.js'
import { MockExamRepository } from '~api/modules/mock-exams/application/mock-exam.repository.js'
import {
  MockExamAttemptNotFound,
  MockExamRetryUnavailable,
  MockExamUnavailable,
} from '~api/modules/mock-exams/domain/errors.js'
import type {
  ExamCandidate,
  NewMockExamAttempt,
} from '~api/modules/mock-exams/domain/mock-exam-attempt.model.js'
import {
  drawExamQuestions,
  shuffleAnswerOptions,
} from '~api/modules/mock-exams/domain/mock-exam-draw.rules.js'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'

import { CurrentAttemptService } from './current-attempt.service.js'

const drawAttempt = Effect.fn('MockExams.drawAttempt')(function* (pathId: QualificationPathId) {
  const mockExamReader = yield* MockExamReader
  const blueprint = yield* mockExamReader.pathBlueprint(pathId)

  if (Option.isNone(blueprint)) {
    return yield* new MockExamUnavailable({ reason: noExamBlueprint })
  }

  const { id: blueprintId, version: blueprintVersion, sections } = blueprint.value
  const candidates = yield* mockExamReader.sectionCandidates(pathId, blueprintId, blueprintVersion)
  const drawn = yield* drawExamQuestions(sections, candidates)

  return { blueprintId, blueprintVersion, drawn }
})

const drawRetry = Effect.fn('MockExams.drawRetry')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  attemptId: MockExamAttemptId,
) {
  const mockExamReader = yield* MockExamReader
  const drawn = yield* mockExamReader.retryCandidates(userId, pathId, attemptId)
  const [first] = drawn

  if (first === undefined) {
    return yield* new MockExamRetryUnavailable({ reason: noRetryQuestions })
  }

  return { blueprintId: first.blueprintId, blueprintVersion: first.blueprintVersion, drawn }
})

const readAttempt = Effect.fn('MockExams.readStartedAttempt')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  attemptId: MockExamAttemptId,
) {
  const currentAttemptService = yield* CurrentAttemptService

  const attempt = yield* currentAttemptService.find(userId, pathId, attemptId)

  if (Option.isNone(attempt)) {
    return yield* new MockExamAttemptNotFound()
  }

  return attempt.value
})

const prepareAttemptStart = Effect.fn('MockExams.prepareAttemptStart')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const mockExamReader = yield* MockExamReader
  const userLockService = yield* UserLockService

  yield* userLockService.lockUser(userId)
  const { goal } = yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })
  const unfinished = yield* mockExamReader.unfinishedAttempt(userId, pathId)

  if (Option.isNone(unfinished)) {
    return { goalVersion: goal.version, existing: Option.none() }
  }

  const { id } = unfinished.value

  const transaction = yield* Transaction
  const attemptEndingService = yield* AttemptEndingService
  yield* transaction.run(attemptEndingService.finishIfExpired(userId, pathId, id))
  const existing = yield* readAttempt(userId, pathId, id)

  return { goalVersion: goal.version, existing: Option.some(existing) }
})

const createAttempt = Effect.fn('MockExams.createAttempt')(function* (
  draft: Omit<NewMockExamAttempt, 'startedAt' | 'status' | 'questionVersion' | 'questions'>,
  drawn: ReadonlyArray<ExamCandidate>,
) {
  const mockExamReader = yield* MockExamReader
  const mockExamRepository = yield* MockExamRepository

  const answers = yield* mockExamReader.candidateAnswers(
    drawn.map(question => question.questionRevisionId),
  )

  const questions = yield* shuffleAnswerOptions(
    drawn.map(question => ({
      ...question,
      answerIds: answers
        .filter(answer => answer.questionRevisionId === question.questionRevisionId)
        .map(answer => answer.answerId),
    })),
  )

  const attemptId = yield* mockExamRepository.createAttempt({
    ...draft,
    startedAt: yield* DateTime.now,
    status: inProgressAttempt,
    questionVersion: initialAttemptQuestionVersion,
    questions,
  })

  const attempt = yield* readAttempt(draft.userId, draft.qualificationPathId, attemptId)

  yield* scheduleAttemptDeadline({
    attemptId,
    userId: draft.userId,
    qualificationPathId: draft.qualificationPathId,
    deadline: attempt.deadline,
  })

  return attempt
})

export const startAttempt = Effect.fn('MockExams.startAttempt')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const transaction = yield* Transaction

  return yield* transaction.run(
    Effect.gen(function* () {
      const { goalVersion, existing } = yield* prepareAttemptStart(userId, pathId)

      if (Option.isSome(existing) && existing.value.status !== finishedAttempt) {
        return existing.value
      }

      const { drawn, blueprintId, blueprintVersion } = yield* drawAttempt(pathId)

      return yield* createAttempt(
        {
          userId,
          qualificationPathId: pathId,
          goalVersion,
          blueprintId,
          blueprintVersion,
          retryOf: Option.none(),
        },
        drawn,
      )
    }),
  )
})

export const startRetry = Effect.fn('MockExams.startRetry')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  sourceAttemptId: MockExamAttemptId,
) {
  const transaction = yield* Transaction

  return yield* transaction.run(
    Effect.gen(function* () {
      const { goalVersion, existing } = yield* prepareAttemptStart(userId, pathId)

      if (Option.isSome(existing)) {
        const attempt = existing.value

        if (Option.getOrNull(attempt.retryOf) === sourceAttemptId) {
          return attempt
        }

        if (attempt.status !== finishedAttempt) {
          return yield* new MockExamRetryUnavailable({ reason: anotherAttemptInProgress })
        }
      }

      const { drawn, blueprintId, blueprintVersion } = yield* drawRetry(
        userId,
        pathId,
        sourceAttemptId,
      )

      return yield* createAttempt(
        {
          userId,
          qualificationPathId: pathId,
          goalVersion,
          blueprintId,
          blueprintVersion,
          retryOf: Option.some(sourceAttemptId),
        },
        drawn,
      )
    }),
  )
})
