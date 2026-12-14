import {
  includesExamPart,
  oralExamAccess,
  writtenExamAccess,
} from '@inzpro/domain/modules/preparation/exam-access'
import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { toLearningContentReadError } from '~api/modules/learning-content/application/errors.js'
import { LinkedQuestionReader } from '~api/modules/learning-content/application/linked-question.reader.js'

import { makeLinkedQuestionStatements } from './linked-question.statements.postgres.js'

export const LinkedQuestionReaderLive = Layer.effect(
  LinkedQuestionReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeLinkedQuestionStatements(sql)

    return LinkedQuestionReader.of({
      unitQuestionCounts: Effect.fn('LinkedQuestionReader.unitQuestionCounts')(function* (
        document,
        accessScope,
        editionId,
      ) {
        const includesWritten = includesExamPart(accessScope, writtenExamAccess)
        const includesOral = includesExamPart(accessScope, oralExamAccess)

        return yield* statements.findUnitQuestionCounts({
          ...document,
          editionId,
          includesWritten,
          includesOral,
        })
      }, toLearningContentReadError),
      linkedWrittenQuestions: Effect.fn('LinkedQuestionReader.linkedWrittenQuestions')(function* (
        document,
        address,
        req,
      ) {
        return yield* statements.paginateWritten({ ...document, address }, req)
      }, toLearningContentReadError),
      linkedOralQuestions: Effect.fn('LinkedQuestionReader.linkedOralQuestions')(function* (
        document,
        address,
        req,
      ) {
        return yield* statements.paginateOral({ ...document, address }, req)
      }, toLearningContentReadError),
    })
  }),
)
