import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import {
  type AttemptQuestionPosition,
  type AttemptQuestionVersion,
  type MockExamAttemptId,
  nextAttemptQuestionVersion,
  pausedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { AttemptEndingService } from '~backend/modules/mock-exams/application/AttemptEndingService.js'
import { MockExamReader } from '~backend/modules/mock-exams/application/MockExamReader.js'
import { MockExamRepository } from '~backend/modules/mock-exams/application/MockExamRepository.js'
import {
  AttemptQuestionConflict,
  AttemptQuestionNotFound,
  MockExamAttemptNotInProgress,
  MockExamAttemptPaused,
  AttemptQuestionWithdrawn,
  InvalidAttemptAnswer,
} from '~backend/modules/mock-exams/domain/Errors.js'
import type { AttemptQuestion } from '~backend/modules/mock-exams/domain/MockExamAttemptModel.js'
import { acceptsDraftWrites } from '~backend/modules/mock-exams/domain/MockExamClockRules.js'
import { AssignmentService } from '~backend/modules/preparation/application/AssignmentService.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

export const saveAttemptAnswer = Effect.fn('MockExams.saveAttemptAnswer')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  attemptId: MockExamAttemptId,
  position: AttemptQuestionPosition,
  change: { readonly answerId: QuestionAnswerId; readonly expectedVersion: AttemptQuestionVersion },
) {
  yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })
  const mockExamReader = yield* MockExamReader
  const mockExamRepository = yield* MockExamRepository
  const transaction = yield* Transaction
  const assignmentService = yield* AssignmentService

  const attemptEndingService = yield* AttemptEndingService
  yield* transaction.run(attemptEndingService.finishIfExpired(userId, pathId, attemptId))

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* assignmentService.lockForShare(userId, pathId)
      const clock = yield* mockExamRepository.lockAttempt(userId, pathId, attemptId)

      if (Option.isNone(clock)) {
        return yield* new AttemptQuestionNotFound()
      }

      if (clock.value.status === pausedAttempt) {
        return yield* new MockExamAttemptPaused()
      }

      if (!acceptsDraftWrites(clock.value, yield* DateTime.now)) {
        return yield* new MockExamAttemptNotInProgress()
      }

      const found = yield* mockExamReader.attemptQuestion(userId, pathId, attemptId, position)

      if (Option.isNone(found)) {
        return yield* new AttemptQuestionNotFound()
      }

      const question = found.value

      if (question.isWithdrawn) {
        return yield* new AttemptQuestionWithdrawn()
      }

      if (!question.answers.some(answer => answer.id === change.answerId)) {
        return yield* new InvalidAttemptAnswer()
      }

      if (Option.contains(question.selectedAnswerId, change.answerId)) {
        return question
      }

      if (change.expectedVersion !== question.version) {
        return yield* new AttemptQuestionConflict({ current: question })
      }

      const version = nextAttemptQuestionVersion(question.version)
      yield* mockExamRepository.saveAttemptAnswer(attemptId, position, change.answerId, version)

      return {
        ...question,
        selectedAnswerId: Option.some(change.answerId),
        version,
      } satisfies AttemptQuestion
    }),
  )
})
