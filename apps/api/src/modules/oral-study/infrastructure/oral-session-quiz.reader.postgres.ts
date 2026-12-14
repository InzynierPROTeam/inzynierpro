import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { toStudyReadError } from '~api/modules/oral-study/application/errors.js'
import { OralSessionQuizReader } from '~api/modules/oral-study/application/oral-session-quiz.reader.js'
import type {
  KnowledgeCheckCandidate,
  OralQuizCheck,
} from '~api/modules/oral-study/domain/oral-session-quiz.model.js'

import {
  type CandidateRow,
  type CheckRow,
  makeSessionQuizStatements,
  type OptionRow,
} from './oral-session-quiz.statements.postgres.js'

const toCandidates = (
  rows: ReadonlyArray<typeof CandidateRow.Type>,
): ReadonlyArray<KnowledgeCheckCandidate> =>
  [...Map.groupBy(rows, row => row.knowledgeCheckRevisionId).values()].flatMap(options =>
    Arr.match(options, {
      onEmpty: () => [],
      onNonEmpty: ([{ optionId: _optionId, ...check }]) => [
        { ...check, optionIds: options.map(option => option.optionId) },
      ],
    }),
  )

const toCheck = (
  { answerIsCorrect, answeredAt, earnedXp, ...check }: typeof CheckRow.Type,
  optionRows: ReadonlyArray<typeof OptionRow.Type>,
): OralQuizCheck => {
  const options = optionRows.filter(option => option.position === check.position)

  return {
    ...check,
    options: options.map(({ id, text, isCorrect }) => ({ id, text, isCorrect })),
    answer:
      answerIsCorrect === null || answeredAt === null
        ? Option.none()
        : Option.some({
            isCorrect: answerIsCorrect,
            earnedXp: earnedXp ?? LearningXp.make(0),
            answeredAt,
            selectedOptionIds: options.flatMap(option => (option.isSelected ? [option.id] : [])),
          }),
  }
}

export const OralSessionQuizReaderLive = Layer.effect(
  OralSessionQuizReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeSessionQuizStatements(sql)

    const withOptions = Effect.fn('OralSessionQuizReader.withOptions')(function* (
      rows: ReadonlyArray<typeof CheckRow.Type>,
    ) {
      const quizId = Arr.head(rows).pipe(Option.map(row => row.quizId))

      if (Option.isNone(quizId)) {
        return []
      }

      const positions = rows.map(row => row.position)
      const optionRows = yield* statements.findOptions({ quizId: quizId.value, positions })

      return rows.map(row => toCheck(row, optionRows))
    })

    return OralSessionQuizReader.of({
      hasIncorrectAnswer: Effect.fn('OralSessionQuizReader.hasIncorrectAnswer')(function* (quizId) {
        const found = yield* statements.findIncorrectAnswer(quizId)

        return Option.isSome(found)
      }, toStudyReadError),
      availableFormats: Effect.fn('OralSessionQuizReader.availableFormats')(function* (sessionId) {
        const rows = yield* statements.findAvailableFormats(sessionId)

        return rows.map(row => row.format)
      }, toStudyReadError),
      candidates: Effect.fn('OralSessionQuizReader.candidates')(function* (sessionId, formats) {
        if (!Arr.isReadonlyArrayNonEmpty(formats)) {
          return []
        }

        return toCandidates(yield* statements.findCandidates({ sessionId, formats }))
      }, toStudyReadError),
      quiz: Effect.fn('OralSessionQuizReader.quiz')(function* (userId, pathId, sessionId) {
        const found = yield* statements.findQuiz({ userId, pathId, sessionId })

        if (Option.isNone(found)) {
          return Option.none()
        }

        const formatRows = yield* statements.findQuizFormats(found.value.id)

        return Option.some({ ...found.value, formats: formatRows.map(row => row.format) })
      }, toStudyReadError),
      checks: Effect.fn('OralSessionQuizReader.checks')(function* (userId, pathId, sessionId, req) {
        const page = yield* statements.paginateChecks({ userId, pathId, sessionId }, req)

        return { ...page, data: yield* withOptions(page.data) }
      }, toStudyReadError),
      check: Effect.fn('OralSessionQuizReader.check')(function* (
        userId,
        pathId,
        sessionId,
        position,
      ) {
        const found = yield* statements.findCheck({ userId, pathId, sessionId, position })

        return Arr.head(yield* withOptions(Option.toArray(found)))
      }, toStudyReadError),
      checkStatistics: Effect.fn('OralSessionQuizReader.checkStatistics')(
        knowledgeCheckRevisionId => statements.findCheckStatistics(knowledgeCheckRevisionId),
        toStudyReadError,
      ),
    })
  }),
)
