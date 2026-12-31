import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { WrittenCatalogueReader } from '../../application/ports/WrittenCatalogueReader.js'
import { makeCatalogueStatements, toContentPath } from './CatalogueReadStatements.js'
import { makeWrittenCatalogueStatements } from './WrittenCatalogueReadStatements.js'

export const layer = Layer.effect(
  WrittenCatalogueReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeWrittenCatalogueStatements(sql)
    const catalogueStatements = makeCatalogueStatements(sql)

    return WrittenCatalogueReader.of({
      questions: Effect.fn('ContentCatalogue.SqlWrittenCatalogueReader.questions')(function* (
        filter,
      ) {
        return yield* statements.paginateQuestions(filter, filter)
      }, InfrastructureError.wrap('WrittenCatalogueReader')),
      question: Effect.fn('ContentCatalogue.SqlWrittenCatalogueReader.question')(function* (
        questionId,
      ) {
        const head = yield* statements.findQuestion(questionId)

        if (Option.isNone(head)) {
          return Option.none()
        }

        const [assignments, examReports] = yield* Effect.all(
          [
            statements.findAssignments({
              questionId,
              documentId: head.value.documentId,
            }),
            catalogueStatements.findReports(questionId),
          ],
          { concurrency: 'unbounded' },
        )

        const paths = assignments.map(row => ({
          ...toContentPath(row),
          assigned: row.assigned,
        }))

        return Option.some({
          ...head.value,
          questionId,
          paths,
          examReports,
        })
      }, InfrastructureError.wrap('WrittenCatalogueReader')),
      revisions: Effect.fn('ContentCatalogue.SqlWrittenCatalogueReader.revisions')(function* (
        questionId,
        page,
      ) {
        return yield* statements.paginateRevisions(questionId, page)
      }, InfrastructureError.wrap('WrittenCatalogueReader')),
      revision: Effect.fn('ContentCatalogue.SqlWrittenCatalogueReader.revision')(function* (
        questionId,
        revisionId,
      ) {
        const head = yield* statements.findRevision({ questionId, revisionId })

        if (Option.isNone(head)) {
          return Option.none()
        }

        const answers = yield* statements.findRevisionAnswers(revisionId)
        const references = yield* catalogueStatements.findWrittenRevisionReferences(revisionId)

        return Option.some({ ...head.value, answers, references })
      }, InfrastructureError.wrap('WrittenCatalogueReader')),
      pathChanges: Effect.fn('ContentCatalogue.SqlWrittenCatalogueReader.pathChanges')(function* (
        questionId,
        page,
      ) {
        return yield* statements.paginatePathChanges(questionId, page)
      }, InfrastructureError.wrap('WrittenCatalogueReader')),
      workItems: Effect.fn('ContentCatalogue.SqlWrittenCatalogueReader.workItems')(function* (
        questionId,
        page,
      ) {
        return yield* catalogueStatements.paginateWorkItems(
          { kind: writtenQuestionRevision, questionId },
          page,
        )
      }, InfrastructureError.wrap('WrittenCatalogueReader')),
    })
  }),
)
