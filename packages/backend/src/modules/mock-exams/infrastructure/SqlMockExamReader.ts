import type { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  type AttemptQuestionPosition,
  ExamActiveSeconds,
  ExamPauseCount,
  type MockExamAttemptId,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { MockExamReader } from '~backend/modules/mock-exams/application/MockExamReader.js'
import type { ExamBlueprint } from '~backend/modules/mock-exams/domain/ExamBlueprintModel.js'
import type {
  AttemptQuestion,
  AttemptReviewQuestion,
  MockExamAttemptSummary,
} from '~backend/modules/mock-exams/domain/MockExamAttemptModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  type attemptSummary,
  makeAttemptStatements,
  type questionRecord,
  type storedSection,
} from './AttemptStatements.js'
import { makeBlueprintStatements } from './BlueprintStatements.js'
import { makeStatisticsStatements } from './StatisticsStatements.js'

const groupByPosition = <Row extends { readonly position: number }>(rows: ReadonlyArray<Row>) =>
  Arr.isReadonlyArrayNonEmpty(rows)
    ? Arr.groupWith(rows, (left, right) => left.position === right.position)
    : []

const toQuestion = (
  rows: ReadonlyArray<typeof questionRecord.Result.Type>,
): Option.Option<AttemptQuestion> =>
  Option.map(Arr.head(rows), first => ({
    position: first.position,
    section: first.section,
    questionId: first.questionId,
    questionRevisionId: first.questionRevisionId,
    body: first.body,
    isWithdrawn: first.isWithdrawn,
    answers: rows.map(row => ({ id: row.answerId, text: row.answerText })),
    selectedAnswerId: first.selectedAnswerId,
    isFlagged: first.isFlagged,
    version: first.version,
  }))

const readSummary = (
  row: typeof attemptSummary.Result.Type,
  sections: ReadonlyArray<typeof storedSection.Result.Type>,
): MockExamAttemptSummary => ({
  id: row.id,
  retryOf: row.retryOf,
  earnedXp: row.earnedXp,
  status: row.status,
  startedAt: row.startedAt,
  finishedAt: row.finishedAt,
  endReason: row.endReason,
  pauseCount: Option.getOrElse(row.pauseCount, () => ExamPauseCount.make(0)),
  pauseSeconds: Option.getOrElse(row.pauseSeconds, () => ExamActiveSeconds.make(0)),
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
      sections,
    }),
  ),
})

export const layer = Layer.effect(
  MockExamReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const attempts = makeAttemptStatements(sql)
    const blueprints = makeBlueprintStatements(sql)
    const statistics = makeStatisticsStatements(sql)

    const readBlueprint = Effect.fnUntraced(function* (
      version: Effect.Success<ReturnType<typeof blueprints.findLatestVersion>>,
    ) {
      if (Option.isNone(version)) {
        return Option.none<ExamBlueprint>()
      }

      const found = version.value

      const rows = yield* blueprints.findSectionDocuments({
        blueprintId: found.id,
        version: found.version,
      })

      const sections = groupByPosition(rows).map(([first, ...rest]) => ({
        position: first.position,
        name: first.name,
        questionCount: first.questionCount,
        documents: [first, ...rest].flatMap(row =>
          row.documentId === null || row.documentTitle === null
            ? []
            : [{ id: row.documentId, title: row.documentTitle }],
        ),
      }))

      return Option.some<ExamBlueprint>({ ...found, sections })
    })

    const readQuestionRows = (
      userId: UserId,
      pathId: QualificationPathId,
      attemptId: MockExamAttemptId,
      positions: ReadonlyArray<AttemptQuestionPosition>,
    ) =>
      positions.length === 0
        ? Effect.succeed([])
        : attempts.findQuestions({ userId, pathId, attemptId, positions })

    const readQuestion: MockExamReader['Service']['attemptQuestion'] = Effect.fn(
      'MockExamReader.attemptQuestion',
    )(
      (userId, pathId, attemptId, position) =>
        readQuestionRows(userId, pathId, attemptId, [position]).pipe(Effect.map(toQuestion)),
      InfrastructureError.wrap('MockExamReader'),
    )

    return MockExamReader.of({
      retryCandidates: Effect.fn('MockExamReader.retryCandidates')(function* (
        userId,
        pathId,
        attemptId,
      ) {
        return yield* attempts.findRetryCandidates({ userId, pathId, attemptId })
      }, InfrastructureError.wrap('MockExamReader')),
      hasFivePassedAttempts: Effect.fn('MockExamReader.hasFivePassedAttempts')(function* (
        userId,
        pathId,
      ) {
        const fifth = yield* attempts.findFifthPassedAttempt({ userId, pathId })

        return Option.isSome(fifth)
      }, InfrastructureError.wrap('MockExamReader')),
      scoreAttempt: Effect.fn('MockExamReader.scoreAttempt')(function* (userId, pathId, attemptId) {
        const score = yield* attempts.findScore({ userId, pathId, attemptId })

        if (Option.isNone(score)) {
          return Option.none()
        }

        const sections = yield* attempts.findSectionScores(attemptId)

        return Option.some({ ...score.value, sections })
      }, InfrastructureError.wrap('MockExamReader')),
      finalAnswers: Effect.fn('MockExamReader.finalAnswers')(function* (attemptId) {
        return yield* attempts.findFinalAnswers(attemptId)
      }, InfrastructureError.wrap('MockExamReader')),
      history: Effect.fn('MockExamReader.history')(function* (userId, pathId, page) {
        const result = yield* attempts.paginateHistory({ userId, pathId }, page)

        const sections =
          result.data.length === 0
            ? []
            : yield* attempts.findStoredSections(result.data.map(row => row.id))

        return mapCursorPage(result, row =>
          readSummary(
            row,
            sections.filter(section => section.attemptId === row.id),
          ),
        )
      }, InfrastructureError.wrap('MockExamReader')),
      review: Effect.fn('MockExamReader.review')(function* (userId, pathId, attemptId, page) {
        const result = yield* attempts.paginateReview({ userId, pathId, attemptId }, page)

        const questionRows = yield* readQuestionRows(
          userId,
          pathId,
          attemptId,
          result.data.map(row => row.position),
        )

        const data = yield* Effect.forEach(result.data, row =>
          Effect.gen(function* () {
            const question = toQuestion(
              questionRows.filter(questionRow => questionRow.position === row.position),
            )

            if (Option.isNone(question)) {
              return yield* Effect.die(new Error('Missing pinned exam question'))
            }

            return {
              ...question.value,
              correctAnswerId: row.correctAnswerId,
              explanation: row.explanation,
              isFavorite: row.isFavorite,
              note: Option.map(
                Option.all({
                  text: Option.fromNullOr(row.noteText),
                  updatedAt: Option.fromNullOr(row.noteUpdatedAt),
                }),
                note => ({ ...note, refersToEarlierWording: row.refersToEarlierWording }),
              ),
            } satisfies AttemptReviewQuestion
          }),
        )

        return { ...result, data }
      }, InfrastructureError.wrap('MockExamReader')),
      pathBlueprint: Effect.fn('MockExamReader.pathBlueprint')(function* (pathId) {
        return yield* readBlueprint(yield* blueprints.findPathVersion(pathId))
      }, InfrastructureError.wrap('MockExamReader')),
      blueprint: Effect.fn('MockExamReader.blueprint')(function* (blueprintId) {
        return yield* readBlueprint(yield* blueprints.findLatestVersion(blueprintId))
      }, InfrastructureError.wrap('MockExamReader')),
      assignedPaths: Effect.fn('MockExamReader.assignedPaths')(function* (blueprintId) {
        const paths = yield* blueprints.findAssignedPaths(blueprintId)

        return paths.map(path => path.qualificationPathId)
      }, InfrastructureError.wrap('MockExamReader')),
      pathDocumentIds: Effect.fn('MockExamReader.pathDocumentIds')(function* (pathId) {
        const documents = yield* blueprints.findPathDocuments(pathId)

        return documents.map(document => document.documentId)
      }, InfrastructureError.wrap('MockExamReader')),
      sectionEligibility: Effect.fn('MockExamReader.sectionEligibility')(function* (
        pathId,
        blueprintId,
        version,
      ) {
        return yield* blueprints.findSectionEligibility({ pathId, blueprintId, version })
      }, InfrastructureError.wrap('MockExamReader')),
      sectionCandidates: Effect.fn('MockExamReader.sectionCandidates')(function* (
        pathId,
        blueprintId,
        version,
      ) {
        return yield* blueprints.findSectionCandidates({ pathId, blueprintId, version })
      }, InfrastructureError.wrap('MockExamReader')),
      candidateAnswers: Effect.fn('MockExamReader.candidateAnswers')(function* (revisionIds) {
        if (!Arr.isReadonlyArrayNonEmpty(revisionIds)) {
          return []
        }

        return yield* blueprints.findCandidateAnswers(revisionIds)
      }, InfrastructureError.wrap('MockExamReader')),
      unfinishedAttempt: Effect.fn('MockExamReader.unfinishedAttempt')(function* (userId, pathId) {
        const attempt = yield* attempts.findUnfinished({ userId, pathId })

        return Option.map(attempt, row => readSummary(row, []))
      }, InfrastructureError.wrap('MockExamReader')),
      latestAttemptId: Effect.fn('MockExamReader.latestAttemptId')(function* (userId, pathId) {
        const latest = yield* attempts.findLatest({ userId, pathId })

        return Option.map(latest, attempt => attempt.id)
      }, InfrastructureError.wrap('MockExamReader')),
      storedAttempt: Effect.fn('MockExamReader.storedAttempt')(function* (
        userId,
        pathId,
        attemptId,
      ) {
        const found = yield* attempts.findDetails({ userId, pathId, attemptId })

        if (Option.isNone(found)) {
          return Option.none()
        }

        const attempt = found.value

        const sections = yield* attempts.findSections({
          attemptId: attempt.id,
          blueprintId: attempt.blueprintId,
          version: attempt.blueprintVersion,
        })

        const questions = yield* attempts.findQuestionStates(attempt.id)
        const resultSections = yield* attempts.findStoredSections([attempt.id])
        const pauses = yield* attempts.findPauses(attempt.id)

        return Option.some({
          ...readSummary(attempt, resultSections),
          retryQuestionCount: attempt.retryQuestionCount,
          durationMinutes: attempt.durationMinutes,
          blueprintPassThreshold: attempt.blueprintPassThreshold,
          pauses,
          questionCount: attempt.questionCount,
          sections,
          questions,
        })
      }, InfrastructureError.wrap('MockExamReader')),
      attemptStatus: Effect.fn('MockExamReader.attemptStatus')(function* (
        userId,
        pathId,
        attemptId,
      ) {
        const found = yield* attempts.findStatus({ userId, pathId, attemptId })

        return Option.map(found, attempt => attempt.status)
      }, InfrastructureError.wrap('MockExamReader')),
      attemptQuestion: readQuestion,
      attemptStatistics: Effect.fn('MockExamReader.attemptStatistics')(function* (
        blueprintId,
        version,
      ) {
        return yield* statistics.findDailyStatistics({ blueprintId, version })
      }, InfrastructureError.wrap('MockExamReader')),
      scoreStatistics: Effect.fn('MockExamReader.scoreStatistics')(function* (
        blueprintId,
        version,
      ) {
        return yield* statistics.findScoreStatistics({ blueprintId, version })
      }, InfrastructureError.wrap('MockExamReader')),
    })
  }),
)
