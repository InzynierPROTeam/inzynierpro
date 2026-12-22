import {
  includesExamPart,
  oralExamAccess,
  writtenExamAccess,
} from '@inzpro/domain/modules/preparation/exam-access'
import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { LinkedQuestionReader } from '~backend/modules/learning-content/application/LinkedQuestionReader.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeLinkedQuestionStatements } from './LinkedQuestionStatements.js'

export const layer = Layer.effect(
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
      }, InfrastructureError.wrap('LinkedQuestionReader')),
      linkedWrittenQuestions: Effect.fn('LinkedQuestionReader.linkedWrittenQuestions')(function* (
        document,
        address,
        req,
      ) {
        return yield* statements.paginateWritten({ ...document, address }, req)
      }, InfrastructureError.wrap('LinkedQuestionReader')),
      linkedOralQuestions: Effect.fn('LinkedQuestionReader.linkedOralQuestions')(function* (
        document,
        address,
        req,
      ) {
        return yield* statements.paginateOral({ ...document, address }, req)
      }, InfrastructureError.wrap('LinkedQuestionReader')),
    })
  }),
)
