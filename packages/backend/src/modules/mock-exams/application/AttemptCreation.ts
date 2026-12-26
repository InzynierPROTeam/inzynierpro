import {
  initialAttemptQuestionVersion,
  inProgressAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { DateTime, type Duration, Effect, Random } from 'effect'

import type { ExamCandidate } from '../domain/ExamDrawPolicy.js'
import { AttemptDeadlineScheduler } from './ports/AttemptDeadlineScheduler.js'
import { ExamBlueprintReader } from './ports/ExamBlueprintReader.js'
import {
  MockExamAttemptRepository,
  type NewMockExamAttempt,
} from './ports/MockExamAttemptRepository.js'

export const createAttempt = Effect.fn('MockExams.AttemptCreation.createAttempt')(function* (
  attempt: Pick<
    NewMockExamAttempt,
    'userId' | 'pathId' | 'goalVersion' | 'blueprintId' | 'blueprintVersion' | 'retryOf'
  >,
  duration: Duration.Duration,
  drawn: ReadonlyArray<ExamCandidate>,
) {
  const examBlueprintReader = yield* ExamBlueprintReader
  const mockExamAttemptRepository = yield* MockExamAttemptRepository
  const attemptDeadlineScheduler = yield* AttemptDeadlineScheduler

  const answers = yield* examBlueprintReader.answerIds(
    drawn.map(question => question.questionRevisionId),
  )

  const questions = yield* Effect.forEach(drawn, question =>
    Random.shuffle(
      answers
        .filter(answer => answer.questionRevisionId === question.questionRevisionId)
        .map(answer => answer.answerId),
    ).pipe(Effect.map(answerIds => ({ ...question, answerIds }))),
  )

  const startedAt = yield* DateTime.now

  const attemptId = yield* mockExamAttemptRepository.create({
    ...attempt,
    status: inProgressAttempt,
    questionVersion: initialAttemptQuestionVersion,
    startedAt,
    questions,
  })

  yield* attemptDeadlineScheduler.schedule({
    attemptId,
    userId: attempt.userId,
    pathId: attempt.pathId,
    deadline: DateTime.addDuration(startedAt, duration),
  })

  return attemptId
})
