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
import {
  makeAttemptRecordStatements,
  type PauseRecord,
  toAttempt,
  toQuestions,
} from './AttemptRecordStatements.js'

const joinedPauses = (
  rows: ReadonlyArray<
    Pick<SummaryRecord, 'id'> & {
      readonly pausedAt: PauseRecord['pausedAt'] | null
      readonly endedAt: PauseRecord['endedAt']
    }
  >,
): ReadonlyArray<PauseRecord> =>
  rows.flatMap(({ id: attemptId, pausedAt, endedAt }) =>
    pausedAt === null ? [] : [{ attemptId, pausedAt, endedAt }],
  )

export const layer = Layer.effect(
  MockExamAttemptReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeAttemptReadStatements(sql)
    const records = makeAttemptRecordStatements(sql)

    const summarize = Effect.fnUntraced(function* (
      rows: ReadonlyArray<SummaryRecord>,
      pauses: ReadonlyArray<PauseRecord>,
    ) {
      const ids: ReadonlyArray<MockExamAttemptId> = rows.map(row => row.id)

      if (!Arr.isReadonlyArrayNonEmpty(ids)) {
        return []
      }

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
      unfinished: Effect.fn('MockExams.SqlMockExamAttemptReader.unfinished')(function* (
        userId,
        pathId,
      ) {
        const rows = yield* statements.findUnfinished({ userId, pathId })

        return Arr.head(yield* summarize(Arr.take(rows, 1), joinedPauses(rows)))
      }, InfrastructureError.wrap('MockExamAttemptReader')),
      latestId: Effect.fn('MockExams.SqlMockExamAttemptReader.latestId')(function* (
        userId,
        pathId,
      ) {
        const latest = yield* statements.findLatest({ userId, pathId })

        return Option.map(latest, attempt => attempt.id)
      }, InfrastructureError.wrap('MockExamAttemptReader')),
      details: Effect.fn('MockExams.SqlMockExamAttemptReader.details')(function* (key) {
        const rows = yield* statements.findDetails(key)

        if (!Arr.isReadonlyArrayNonEmpty(rows)) {
          return Option.none()
        }

        const [row] = rows
        const summaries = yield* summarize([row], joinedPauses(rows))
        const sections = yield* statements.findSections(key.attemptId)
        const questions = yield* statements.findQuestionStates(key.attemptId)

        return Option.map(Arr.head(summaries), summary => ({
          ...summary,
          blueprintPassThreshold: row.blueprintPassThreshold,
          hasFinishedRetry: row.hasFinishedRetry,
          sections,
          questions,
        }))
      }, InfrastructureError.wrap('MockExamAttemptReader')),
      question: Effect.fn('MockExams.SqlMockExamAttemptReader.question')(function* (key, position) {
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
      retryQuestionCount: Effect.fn('MockExams.SqlMockExamAttemptReader.retryQuestionCount')(
        function* (attemptId) {
          const { count } = yield* statements.countRetryable(attemptId)

          return count
        },
        InfrastructureError.wrap('MockExamAttemptReader'),
      ),
      history: Effect.fn('MockExams.SqlMockExamAttemptReader.history')(function* (
        userId,
        pathId,
        request,
      ) {
        const page = yield* statements.paginateHistory({ userId, pathId }, request)
        const ids = page.data.map(row => row.id)
        const pauses = Arr.isArrayNonEmpty(ids) ? yield* records.findPauses(ids) : []

        return { ...page, data: yield* summarize(page.data, pauses) }
      }, InfrastructureError.wrap('MockExamAttemptReader')),
      review: Effect.fn('MockExams.SqlMockExamAttemptReader.review')(function* (key, request) {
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
