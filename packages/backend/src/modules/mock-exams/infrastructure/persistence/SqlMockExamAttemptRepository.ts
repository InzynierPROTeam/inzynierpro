import { AttemptQuestionPosition } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Array as Arr, Duration, Effect, Layer, Match, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { MockExamAttemptRepository } from '../../application/ports/MockExamAttemptRepository.js'
import { statusOf } from '../../domain/MockExamAttempt.js'
import { makeAttemptRecordStatements, toAttempt, toQuestions } from './AttemptRecordStatements.js'
import { makeAttemptScoringStatements } from './AttemptScoringStatements.js'
import { makeAttemptWritingStatements } from './AttemptWritingStatements.js'
import { makeRetryableQuestionStatements } from './RetryableQuestionStatements.js'

export const layer = Layer.effect(
  MockExamAttemptRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const writing = makeAttemptWritingStatements(sql)
    const scoring = makeAttemptScoringStatements(sql)
    const retries = makeRetryableQuestionStatements(sql)
    const records = makeAttemptRecordStatements(sql)

    return MockExamAttemptRepository.of({
      lock: Effect.fn('MockExams.SqlMockExamAttemptRepository.lock')(function* (key) {
        const record = yield* writing.lockAttempt(key)

        if (Option.isNone(record)) {
          return Option.none()
        }

        const pauses = yield* records.findPauses([key.attemptId])

        return Option.some(yield* toAttempt(record.value, pauses))
      }, InfrastructureError.wrap('MockExamAttemptRepository')),
      create: Effect.fn('MockExams.SqlMockExamAttemptRepository.create')(function* (attempt) {
        const created = yield* writing.add({
          userId: attempt.userId,
          qualificationPathId: attempt.pathId,
          blueprintId: attempt.blueprintId,
          blueprintVersion: attempt.blueprintVersion,
          userExamGoalVersion: attempt.goalVersion,
          retryOf: attempt.retryOf,
          status: attempt.status,
          startedAt: attempt.startedAt,
        })

        const questions = attempt.questions.map((question, index) => ({
          attemptId: created.id,
          position: AttemptQuestionPosition.make(index + 1),
          blueprintId: attempt.blueprintId,
          blueprintVersion: attempt.blueprintVersion,
          sectionPosition: question.section,
          questionId: question.questionId,
          questionRevisionId: question.questionRevisionId,
          version: attempt.questionVersion,
        }))

        const options = attempt.questions.flatMap((question, index) =>
          question.answerIds.map((answerId, optionIndex) => ({
            attemptId: created.id,
            position: AttemptQuestionPosition.make(index + 1),
            questionRevisionId: question.questionRevisionId,
            optionPosition: optionIndex + 1,
            questionAnswerId: answerId,
          })),
        )

        if (Arr.isArrayNonEmpty(questions)) {
          yield* writing.addQuestions(questions)
        }

        if (Arr.isArrayNonEmpty(options)) {
          yield* writing.addAnswerOptions(options)
        }

        return created.id
      }, InfrastructureError.wrap('MockExamAttemptRepository')),
      save: Effect.fn('MockExams.SqlMockExamAttemptRepository.save')(function* (
        attempt,
        event,
        pauses,
      ) {
        const id = attempt.id
        const status = statusOf(attempt)

        yield* Match.valueTags(event, {
          AttemptPaused: ({ pausedAt }) =>
            writing
              .changeStatus({ id, status })
              .pipe(Effect.andThen(writing.addPause({ attemptId: id, pausedAt }))),
          AttemptResumed: ({ resumedAt }) =>
            writing
              .changeStatus({ id, status })
              .pipe(Effect.andThen(writing.endOpenPause({ attemptId: id, endedAt: resumedAt }))),
          AttemptAbandoned: ({ abandonedAt }) =>
            writing
              .abandon({
                id,
                status,
                finishedAt: Option.some(abandonedAt),
                pauseCount: Option.some(pauses.pauseCount),
                pauseSeconds: Option.some(pauses.pauseSeconds),
              })
              .pipe(Effect.andThen(writing.endOpenPause({ attemptId: id, endedAt: abandonedAt }))),
        })
      }, InfrastructureError.wrap('MockExamAttemptRepository')),
      question: Effect.fn('MockExams.SqlMockExamAttemptRepository.question')(function* (
        attemptId,
        position,
      ) {
        const rows = yield* records.findQuestions({ attemptId, positions: [position] })

        return Arr.head(toQuestions(rows))
      }, InfrastructureError.wrap('MockExamAttemptRepository')),
      saveQuestion: Effect.fn('MockExams.SqlMockExamAttemptRepository.saveQuestion')(function* (
        attemptId,
        { position, selectedAnswerId, answeredAt, isFlagged, version },
      ) {
        yield* writing.saveQuestion({
          attemptId,
          position,
          selectedAnswerId,
          answeredAt,
          isFlagged,
          version,
        })
      }, InfrastructureError.wrap('MockExamAttemptRepository')),
      freezeAnswerSheet: Effect.fn('MockExams.SqlMockExamAttemptRepository.freezeAnswerSheet')(
        function* ({ id }) {
          yield* scoring.scoreWithdrawnQuestions(id)

          const sections = yield* scoring.findSheetSections(id)
          const questions = yield* scoring.findFrozenQuestions(id)

          return {
            blueprintPassThreshold: sections[0].blueprintPassThreshold,
            sections: sections.map(({ position, name }) => ({ position, name })),
            questions: questions.map(
              ({ selectedAnswerId, answeredAt, isCorrect, ...question }) => ({
                ...question,
                answer: Option.all({
                  answerId: selectedAnswerId,
                  isCorrect: Option.fromNullOr(isCorrect),
                  answeredAt,
                }),
              }),
            ),
          }
        },
        InfrastructureError.wrap('MockExamAttemptRepository'),
      ),
      finish: Effect.fn('MockExams.SqlMockExamAttemptRepository.finish')(function* (
        attempt,
        { result, earnedXp, badges },
      ) {
        yield* scoring.finish({
          id: attempt.id,
          status: statusOf(attempt),
          earnedXp,
          endReason: Option.some(attempt.endReason),
          finishedAt: Option.some(attempt.finishedAt),
          correctCount: Option.some(result.correct),
          incorrectCount: Option.some(result.incorrect),
          unansweredCount: Option.some(result.unanswered),
          percent: Option.some(result.percent),
          passed: result.passed,
          activeSeconds: Option.some(result.activeSeconds),
          pauseCount: Option.some(result.pauseCount),
          pauseSeconds: Option.some(result.pauseSeconds),
          grantedBadges: Option.some(badges),
        })
        yield* writing.endOpenPause({ attemptId: attempt.id, endedAt: attempt.finishedAt })

        const sections = result.sections.map(section => ({
          attemptId: attempt.id,
          blueprintId: attempt.blueprintId,
          blueprintVersion: attempt.blueprintVersion,
          position: section.position,
          questionCount: section.questionCount,
          correctCount: section.correct,
        }))

        if (Arr.isArrayNonEmpty(sections)) {
          yield* scoring.addSectionResults(sections)
        }
      }, InfrastructureError.wrap('MockExamAttemptRepository')),
      countPassedFullExams: Effect.fn(
        'MockExams.SqlMockExamAttemptRepository.countPassedFullExams',
      )(function* (userId, pathId) {
        const { count } = yield* scoring.countPassedFullExams({ userId, pathId })

        return count
      }, InfrastructureError.wrap('MockExamAttemptRepository')),
      retrySource: Effect.fn('MockExams.SqlMockExamAttemptRepository.retrySource')(function* (key) {
        const source = yield* retries.findRetrySource(key)

        return Option.map(source, ({ durationMinutes, ...record }) => ({
          ...record,
          duration: Duration.minutes(durationMinutes),
        }))
      }, InfrastructureError.wrap('MockExamAttemptRepository')),
      retryableQuestions: Effect.fn('MockExams.SqlMockExamAttemptRepository.retryableQuestions')(
        attemptId => retries.findRetryableQuestions(attemptId),
        InfrastructureError.wrap('MockExamAttemptRepository'),
      ),
      deletePathAttempts: Effect.fn('MockExams.SqlMockExamAttemptRepository.deletePathAttempts')(
        (userId, pathId) => writing.deletePathAttempts({ userId, pathId }),
        InfrastructureError.wrap('MockExamAttemptRepository'),
      ),
    })
  }),
)
