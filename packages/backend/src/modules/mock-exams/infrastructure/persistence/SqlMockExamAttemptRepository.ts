import { AttemptQuestionPosition } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Array as Arr, Duration, Effect, Layer, Match, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { MockExamAttemptRepository } from '../../application/ports/MockExamAttemptRepository.js'
import * as AttemptClockPolicy from '../../domain/AttemptClockPolicy.js'
import { statusOf } from '../../domain/MockExamAttempt.js'
import { makeAttemptRecordStatements, toAttempt, toQuestions } from './AttemptRecordStatements.js'
import { makeAttemptStatements } from './AttemptStatements.js'

export const layer = Layer.effect(
  MockExamAttemptRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeAttemptStatements(sql)
    const records = makeAttemptRecordStatements(sql)

    return MockExamAttemptRepository.of({
      lock: Effect.fn('MockExamAttemptRepository.lock')(function* ({ userId, attemptId, pathId }) {
        const record = yield* statements.lockAttempt({
          userId,
          attemptId,
          pathId: pathId ?? null,
        })

        if (Option.isNone(record)) {
          return Option.none()
        }

        const pauses = yield* records.findPauses([attemptId])

        return Option.some(yield* toAttempt(record.value, pauses))
      }, InfrastructureError.wrap('MockExamAttemptRepository')),
      create: Effect.fn('MockExamAttemptRepository.create')(function* (attempt) {
        const created = yield* statements.add({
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
          yield* statements.addQuestions(questions)
        }

        if (Arr.isArrayNonEmpty(options)) {
          yield* statements.addAnswerOptions(options)
        }

        return created.id
      }, InfrastructureError.wrap('MockExamAttemptRepository')),
      save: Effect.fn('MockExamAttemptRepository.save')(function* (attempt, event) {
        const id = attempt.id
        const status = statusOf(attempt)

        yield* Match.valueTags(event, {
          AttemptPaused: ({ pausedAt }) =>
            statements
              .changeStatus({ id, status })
              .pipe(Effect.andThen(statements.addPause({ attemptId: id, pausedAt }))),
          AttemptResumed: ({ resumedAt }) =>
            statements
              .changeStatus({ id, status })
              .pipe(Effect.andThen(statements.endOpenPause({ attemptId: id, endedAt: resumedAt }))),
          AttemptAbandoned: ({ abandonedAt }) => {
            const { pauseCount, pauseSeconds } = AttemptClockPolicy.pausesOf(attempt)

            return statements
              .abandon({
                id,
                status,
                finishedAt: Option.some(abandonedAt),
                pauseCount: Option.some(pauseCount),
                pauseSeconds: Option.some(pauseSeconds),
              })
              .pipe(
                Effect.andThen(statements.endOpenPause({ attemptId: id, endedAt: abandonedAt })),
              )
          },
        })
      }, InfrastructureError.wrap('MockExamAttemptRepository')),
      question: Effect.fn('MockExamAttemptRepository.question')(function* (attemptId, position) {
        const rows = yield* records.findQuestions({ attemptId, positions: [position] })

        return Arr.head(toQuestions(rows))
      }, InfrastructureError.wrap('MockExamAttemptRepository')),
      saveQuestion: Effect.fn('MockExamAttemptRepository.saveQuestion')(function* (
        attemptId,
        { position, selectedAnswerId, answeredAt, isFlagged, version },
      ) {
        yield* statements.saveQuestion({
          attemptId,
          position,
          selectedAnswerId,
          answeredAt,
          isFlagged,
          version,
        })
      }, InfrastructureError.wrap('MockExamAttemptRepository')),
      freezeAnswerSheet: Effect.fn('MockExamAttemptRepository.freezeAnswerSheet')(function* ({
        id,
      }) {
        yield* statements.scoreWithdrawnQuestions(id)

        const sections = yield* statements.findSheetSections(id)
        const questions = yield* statements.findFrozenQuestions(id)

        return {
          blueprintPassThreshold: sections[0].blueprintPassThreshold,
          sections: sections.map(({ position, name }) => ({ position, name })),
          questions: questions.map(({ selectedAnswerId, answeredAt, isCorrect, ...question }) => ({
            ...question,
            answer: Option.all({
              answerId: selectedAnswerId,
              isCorrect: Option.fromNullOr(isCorrect),
              answeredAt,
            }),
          })),
        }
      }, InfrastructureError.wrap('MockExamAttemptRepository')),
      finish: Effect.fn('MockExamAttemptRepository.finish')(function* (
        attempt,
        { result, earnedXp, badges },
      ) {
        yield* statements.finish({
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
        yield* statements.endOpenPause({ attemptId: attempt.id, endedAt: attempt.finishedAt })

        const sections = result.sections.map(section => ({
          attemptId: attempt.id,
          blueprintId: attempt.blueprintId,
          blueprintVersion: attempt.blueprintVersion,
          position: section.position,
          questionCount: section.questionCount,
          correctCount: section.correct,
        }))

        if (Arr.isArrayNonEmpty(sections)) {
          yield* statements.addSectionResults(sections)
        }
      }, InfrastructureError.wrap('MockExamAttemptRepository')),
      countPassedFullExams: Effect.fn('MockExamAttemptRepository.countPassedFullExams')(function* (
        userId,
        pathId,
      ) {
        const { count } = yield* statements.countPassedFullExams({ userId, pathId })

        return count
      }, InfrastructureError.wrap('MockExamAttemptRepository')),
      retrySource: Effect.fn('MockExamAttemptRepository.retrySource')(function* (key) {
        const source = yield* statements.findRetrySource(key)

        return Option.map(source, ({ durationMinutes, ...record }) => ({
          ...record,
          duration: Duration.minutes(durationMinutes),
        }))
      }, InfrastructureError.wrap('MockExamAttemptRepository')),
      retryableQuestions: Effect.fn('MockExamAttemptRepository.retryableQuestions')(
        attemptId => statements.findRetryableQuestions(attemptId),
        InfrastructureError.wrap('MockExamAttemptRepository'),
      ),
      deletePathAttempts: Effect.fn('MockExamAttemptRepository.deletePathAttempts')(
        (userId, pathId) => statements.deletePathAttempts({ userId, pathId }),
        InfrastructureError.wrap('MockExamAttemptRepository'),
      ),
    })
  }),
)
