import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { plainText } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Match, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { QuestionContentRevisionReader } from '~backend/modules/learning-content/application/QuestionContentRevisionReader.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeQuestionContentRevisionStatements } from './QuestionContentRevisionStatements.js'

export const layer = Layer.effect(
  QuestionContentRevisionReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeQuestionContentRevisionStatements(sql)

    return QuestionContentRevisionReader.of({
      isPublishedOnPath: Effect.fn('QuestionContentRevisionReader.isPublishedOnPath')(function* (
        pathId,
        revision,
      ) {
        const published = yield* Match.value(revision).pipe(
          Match.when({ kind: writtenQuestionRevision }, ({ revisionId }) =>
            statements.findWrittenOnPath({ revisionId, pathId }),
          ),
          Match.when({ kind: oralQuestionRevision }, ({ revisionId }) =>
            statements.findOralOnPath({ revisionId, pathId }),
          ),
          Match.when({ kind: knowledgeCheckRevision }, ({ revisionId }) =>
            statements.findCheckOnPath({ revisionId, pathId }),
          ),
          Match.exhaustive,
        )

        return Option.isSome(published)
      }, InfrastructureError.wrap('QuestionContentRevisionReader')),
      texts: Effect.fn('QuestionContentRevisionReader.texts')(function* (revisions) {
        const writtenIds = revisions.flatMap(revision =>
          revision.kind === writtenQuestionRevision ? [revision.revisionId] : [],
        )

        const oralIds = revisions.flatMap(revision =>
          revision.kind === oralQuestionRevision ? [revision.revisionId] : [],
        )

        const checkIds = revisions.flatMap(revision =>
          revision.kind === knowledgeCheckRevision ? [revision.revisionId] : [],
        )

        const written =
          writtenIds.length === 0 ? [] : yield* statements.findWrittenTexts(writtenIds)

        const checks = checkIds.length === 0 ? [] : yield* statements.findCheckTexts(checkIds)

        const oral = oralIds.length === 0 ? [] : yield* statements.findOralBodies(oralIds)

        return [
          ...written,
          ...checks,
          ...oral.map(row => ({ revisionId: row.revisionId, text: plainText(row.body) })),
        ]
      }, InfrastructureError.wrap('QuestionContentRevisionReader')),
    })
  }),
)
