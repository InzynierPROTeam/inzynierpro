import {
  includesExamPart,
  oralExamAccess,
  writtenExamAccess,
} from '@inzpro/domain/modules/preparation/exam-access'
import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { LinkedQuestionReader } from '../../application/ports/LinkedQuestionReader.js'
import { makeLinkedQuestionReadStatements } from './LinkedQuestionReadStatements.js'

export const layer = Layer.effect(
  LinkedQuestionReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeLinkedQuestionReadStatements(sql)

    return LinkedQuestionReader.of({
      unitQuestionCounts: Effect.fn('LearningContent.SqlLinkedQuestionReader.unitQuestionCounts')(
        function* (document, accessScope, editionId) {
          const includesWritten = includesExamPart(accessScope, writtenExamAccess)
          const includesOral = includesExamPart(accessScope, oralExamAccess)

          return yield* statements.findUnitQuestionCounts({
            ...document,
            editionId,
            includesWritten,
            includesOral,
          })
        },
        InfrastructureError.wrap('LinkedQuestionReader'),
      ),
      linkedWrittenQuestions: Effect.fn(
        'LearningContent.SqlLinkedQuestionReader.linkedWrittenQuestions',
      )(function* (document, address, req) {
        return yield* statements.paginateWritten({ ...document, address }, req)
      }, InfrastructureError.wrap('LinkedQuestionReader')),
      linkedOralQuestions: Effect.fn('LearningContent.SqlLinkedQuestionReader.linkedOralQuestions')(
        function* (document, address, req) {
          return yield* statements.paginateOral({ ...document, address }, req)
        },
        InfrastructureError.wrap('LinkedQuestionReader'),
      ),
    })
  }),
)
