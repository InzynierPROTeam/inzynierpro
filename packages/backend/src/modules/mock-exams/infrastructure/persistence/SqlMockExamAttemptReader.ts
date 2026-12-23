import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  type AttemptSummary,
  MockExamAttemptReader,
} from '../../application/ports/MockExamAttemptReader.js'
import { makeAttemptReadStatements, type SummaryRecord } from './AttemptReadStatements.js'
import { makeAttemptRecordStatements, toAttempt, toQuestions } from './AttemptRecordStatements.js'

export const layer = Layer.effect(
  MockExamAttemptReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeAttemptReadStatements(sql)
    const records = makeAttemptRecordStatements(sql)

    const summarize = Effect.fnUntraced(function* (rows: ReadonlyArray<SummaryRecord>) {
      const ids: ReadonlyArray<MockExamAttemptId> = rows.map(row => row.id)

      if (!Arr.isReadonlyArrayNonEmpty(ids)) {
        return []
      }

      const pauses = yield* records.findPauses(ids)
      const sections = yield* statements.findResultSections(ids)

      const attempts = yield* Effect.forEach(rows, row =>
        toAttempt(
          row,
          pauses.filter(pause => pause.attemptId === row.id),
        ).pipe(Effect.map(attempt => ({ row, attempt }))),
      )

      return attempts.map(({ row, attempt }): AttemptSummary => ({
        attempt,
        earnedXp: row.earnedXp,
        badges: Option.getOrElse(row.grantedBadges, () => []),
        result: Option.map(
          Option.all({
            correct: row.correctCount,
            incorrect: row.incorrectCount,
            unanswered: row.unansweredCount,
            percent: row.percent,
            activeSeconds: row.activeSeconds,
            pauseCount: row.pauseCount,
            pauseSeconds: row.pauseSeconds,
          }),
          counts => ({
            ...counts,
            scored: QuestionCount.make(counts.correct + counts.incorrect),
            passed: row.passed,
            sections: sections.filter(section => section.attemptId === row.id),
          }),
        ),
      }))
    })

    return MockExamAttemptReader.of({
      unfinished: Effect.fn('MockExamAttemptReader.unfinished')(function* (userId, pathId) {
        const row = yield* statements.findUnfinished({ userId, pathId })

        return Arr.head(yield* summarize(Option.toArray(row)))
      }, InfrastructureError.wrap('MockExamAttemptReader')),
      latestId: Effect.fn('MockExamAttemptReader.latestId')(function* (userId, pathId) {
        const latest = yield* statements.findLatest({ userId, pathId })

        return Option.map(latest, attempt => attempt.id)
      }, InfrastructureError.wrap('MockExamAttemptReader')),
      details: Effect.fn('MockExamAttemptReader.details')(function* (key) {
        const row = yield* statements.findDetails(key)

        if (Option.isNone(row)) {
          return Option.none()
        }

        const summaries = yield* summarize([row.value])
        const sections = yield* statements.findSections(key.attemptId)
        const questions = yield* statements.findQuestionStates(key.attemptId)

        return Option.map(Arr.head(summaries), summary => ({
          ...summary,
          blueprintPassThreshold: row.value.blueprintPassThreshold,
          hasFinishedRetry: row.value.hasFinishedRetry,
          sections,
          questions,
        }))
      }, InfrastructureError.wrap('MockExamAttemptReader')),
      question: Effect.fn('MockExamAttemptReader.question')(function* (key, position) {
        const attempt = yield* statements.findStatus(key)

        if (Option.isNone(attempt)) {
          return Option.none()
        }

        const rows = yield* records.findQuestions({
          attemptId: key.attemptId,
          positions: [position],
        })

        return Option.map(Arr.head(toQuestions(rows)), question => ({
          status: attempt.value.status,
          question,
        }))
      }, InfrastructureError.wrap('MockExamAttemptReader')),
      retryQuestionCount: Effect.fn('MockExamAttemptReader.retryQuestionCount')(function* (
        attemptId,
      ) {
        const { count } = yield* statements.countRetryable(attemptId)

        return count
      }, InfrastructureError.wrap('MockExamAttemptReader')),
      history: Effect.fn('MockExamAttemptReader.history')(function* (userId, pathId, request) {
        const page = yield* statements.paginateHistory({ userId, pathId }, request)

        return { ...page, data: yield* summarize(page.data) }
      }, InfrastructureError.wrap('MockExamAttemptReader')),
      review: Effect.fn('MockExamAttemptReader.review')(function* (key, request) {
        const page = yield* statements.paginateReview(key, request)
        const positions = page.data.map(row => row.position)

        const rows = Arr.isArrayNonEmpty(positions)
          ? yield* records.findQuestions({ attemptId: key.attemptId, positions })
          : []

        return {
          ...page,
          data: Arr.zipWith(
            toQuestions(rows),
            page.data,
            (question, { correctAnswerId, explanation }) => ({
              ...question,
              correctAnswerId,
              explanation,
            }),
          ),
        }
      }, InfrastructureError.wrap('MockExamAttemptReader')),
    })
  }),
)
