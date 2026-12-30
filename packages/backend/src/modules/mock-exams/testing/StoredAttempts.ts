import { Percent } from '@inzpro/domain/common/percent'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import {
  AttemptQuestionPosition,
  ExamActiveSeconds,
  ExamPauseCount,
  initialAttemptQuestionVersion,
  inProgressAttempt,
  nextAttemptQuestionVersion,
  type MockExamAttemptId,
  submittedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Duration, Effect, Option, Struct } from 'effect'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import { catalogueTestTime } from '~backend/testing/Clock.js'
import { examConfiguration, publishExam } from '~backend/testing/ExamContent.js'

import {
  MockExamAttemptRepository,
  type NewMockExamAttempt,
} from '../application/ports/MockExamAttemptRepository.js'
import { MockExamAttempt } from '../domain/MockExamAttempt.js'
import * as ExamLearner from './ExamLearner.js'

export const publishedExam = Effect.fnUntraced(function* (
  drawn: number,
  passThreshold: number = 1,
) {
  return yield* publishedExamFor(yield* ExamLearner.onboardedLearner(), drawn, passThreshold)
})

export const publishedExamFor = Effect.fnUntraced(function* (
  learner: Effect.Success<ReturnType<typeof ExamLearner.onboardedLearner>>,
  drawn: number,
  passThreshold: number = 1,
  configuration: typeof examConfiguration = examConfiguration,
) {
  const exam = yield* publishExam({ sections: [{ drawn }], passThreshold, configuration })
  const preparationAccess = yield* PreparationAccess
  const path = yield* preparationAccess.require(learner.userId, exam.pathId)
  const { questions, documentId, position } = exam.sections[0]!

  const attempt: NewMockExamAttempt = {
    userId: learner.userId,
    pathId: exam.pathId,
    goalVersion: path.goal.version,
    blueprintId: exam.blueprintId,
    blueprintVersion: exam.version,
    retryOf: Option.none(),
    status: inProgressAttempt,
    questionVersion: initialAttemptQuestionVersion,
    startedAt: catalogueTestTime,
    questions: questions.map(question => ({
      section: position,
      questionId: question.id,
      questionRevisionId: question.revisionId,
      answerIds: question.answers.map(answer => answer.id).toReversed(),
    })),
  }

  return {
    exam,
    documentId,
    questions,
    attempt,
    duration: Duration.minutes(10),
    revisions: questions.map(({ body, answers }) => ({
      body,
      answers: answers.map(({ id, text }) => ({ id, text })),
    })),
  }
})

export type Published = Effect.Success<ReturnType<typeof publishedExam>>

const answerTexts = ['A', 'B', 'C'] as const

const none = QuestionCount.make(0)

export const startedAttempt = Effect.fnUntraced(function* (published: Published) {
  const mockExamAttemptRepository = yield* MockExamAttemptRepository
  const attemptId = yield* mockExamAttemptRepository.create(published.attempt)
  const { userId, pathId } = published.attempt

  return { userId, pathId, attemptId }
})

export const answer = Effect.fnUntraced(function* (
  published: Published,
  attemptId: MockExamAttemptId,
  texts: ReadonlyArray<(typeof answerTexts)[number] | null>,
) {
  const mockExamAttemptRepository = yield* MockExamAttemptRepository

  yield* Effect.forEach(texts, (text, index) =>
    Effect.gen(function* () {
      const question = Option.getOrThrow(
        yield* mockExamAttemptRepository.question(
          attemptId,
          AttemptQuestionPosition.make(index + 1),
        ),
      )

      const chosen = published.questions[index]!.answers.find(option => option.text === text)

      if (chosen !== undefined) {
        yield* mockExamAttemptRepository.saveQuestion(attemptId, {
          ...question,
          selectedAnswerId: Option.some(chosen.id),
          answeredAt: Option.some(catalogueTestTime),
          version: nextAttemptQuestionVersion(question.version),
        })
      }
    }),
  )
})

export const finishedFrom = (running: MockExamAttempt) =>
  MockExamAttempt.cases.Finished.make({
    ...Struct.omit(running, ['_tag']),
    finishedAt: catalogueTestTime,
    endReason: submittedAttempt,
  })

export const finishAs = Effect.fnUntraced(function* (published: Published, passed: boolean) {
  const mockExamAttemptRepository = yield* MockExamAttemptRepository
  const key = yield* startedAttempt(published)
  const finished = finishedFrom(Option.getOrThrow(yield* mockExamAttemptRepository.lock(key)))

  yield* mockExamAttemptRepository.freezeAnswerSheet(finished)
  yield* mockExamAttemptRepository.finish(finished, {
    result: {
      correct: none,
      incorrect: none,
      unanswered: none,
      scored: none,
      percent: Percent.make(0),
      passed: Option.some(passed),
      activeSeconds: ExamActiveSeconds.make(0),
      pauseCount: ExamPauseCount.make(0),
      pauseSeconds: ExamActiveSeconds.make(0),
      sections: [],
    },
    earnedXp: LearningXp.make(0),
    badges: [],
  })

  return key
})
