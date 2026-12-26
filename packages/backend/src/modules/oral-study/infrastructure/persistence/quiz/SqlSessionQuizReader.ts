import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { SessionQuizReader } from '../../../application/ports/SessionQuizReader.js'
import type { KnowledgeCheckCandidate, QuizCheck } from '../../../domain/quiz/SessionQuiz.js'
import {
  type CandidateRow,
  type CheckRow,
  makeSessionQuizReadStatements,
  type OptionRow,
} from './SessionQuizReadStatements.js'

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
  { answerIsCorrect, answeredAt, ...check }: typeof CheckRow.Type,
  optionRows: ReadonlyArray<typeof OptionRow.Type>,
): QuizCheck => {
  const options = optionRows.filter(option => option.position === check.position)

  return {
    ...check,
    options: options.map(({ id, text, isCorrect }) => ({ id, text, isCorrect })),
    answer:
      answerIsCorrect === null || answeredAt === null
        ? Option.none()
        : Option.some({
            isCorrect: answerIsCorrect,
            answeredAt,
            selectedOptionIds: options.flatMap(option => (option.isSelected ? [option.id] : [])),
          }),
  }
}

export const layer = Layer.effect(
  SessionQuizReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeSessionQuizReadStatements(sql)

    const withOptions = Effect.fn('OralStudy.SqlSessionQuizReader.withOptions')(function* (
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

    return SessionQuizReader.of({
      hasIncorrectAnswer: Effect.fn('OralStudy.SqlSessionQuizReader.hasIncorrectAnswer')(function* (
        quizId,
      ) {
        const found = yield* statements.findIncorrectAnswer(quizId)

        return Option.isSome(found)
      }, InfrastructureError.wrap('SessionQuizReader')),
      availableFormats: Effect.fn('OralStudy.SqlSessionQuizReader.availableFormats')(function* (
        sessionId,
      ) {
        const rows = yield* statements.findAvailableFormats(sessionId)

        return rows.map(row => row.format)
      }, InfrastructureError.wrap('SessionQuizReader')),
      candidates: Effect.fn('OralStudy.SqlSessionQuizReader.candidates')(function* (
        sessionId,
        formats,
      ) {
        if (!Arr.isReadonlyArrayNonEmpty(formats)) {
          return []
        }

        return toCandidates(yield* statements.findCandidates({ sessionId, formats }))
      }, InfrastructureError.wrap('SessionQuizReader')),
      quiz: Effect.fn('OralStudy.SqlSessionQuizReader.quiz')(function* (key) {
        const found = yield* statements.findQuiz(key)

        if (Option.isNone(found)) {
          return Option.none()
        }

        const formatRows = yield* statements.findQuizFormats(found.value.id)

        return Option.some({ ...found.value, formats: formatRows.map(row => row.format) })
      }, InfrastructureError.wrap('SessionQuizReader')),
      checks: Effect.fn('OralStudy.SqlSessionQuizReader.checks')(function* (key, request) {
        const page = yield* statements.paginateChecks(key, request)

        return { ...page, data: yield* withOptions(page.data) }
      }, InfrastructureError.wrap('SessionQuizReader')),
      check: Effect.fn('OralStudy.SqlSessionQuizReader.check')(function* (key, position) {
        const found = yield* statements.findCheck({ ...key, position })

        return Arr.head(yield* withOptions(Option.toArray(found)))
      }, InfrastructureError.wrap('SessionQuizReader')),
    })
  }),
)
