import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { toContentCatalogueReadError } from '~api/modules/content-catalogue/application/errors.js'

import { WrittenCatalogueReader } from '../application/written-catalogue.reader.js'
import { pageLinkedWorkItems, toContentPath } from './catalogue-shared.reader.postgres.js'
import { makeCatalogueStatements } from './catalogue.statements.postgres.js'
import { makeWrittenCatalogueStatements } from './written-catalogue.statements.postgres.js'

export const WrittenCatalogueReaderLive = Layer.effect(
  WrittenCatalogueReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeWrittenCatalogueStatements(sql)
    const catalogueStatements = makeCatalogueStatements(sql)

    return WrittenCatalogueReader.of({
      questions: Effect.fn('WrittenCatalogueReader.questions')(function* (filter) {
        return yield* statements.paginateQuestions(filter, filter)
      }, toContentCatalogueReadError),
      question: Effect.fn('WrittenCatalogueReader.question')(function* (questionId) {
        const head = yield* statements.findQuestion(questionId)

        if (Option.isNone(head)) {
          return Option.none()
        }

        const assignments = yield* statements.findAssignments({
          questionId,
          documentId: head.value.documentId,
        })

        const paths = assignments.map(row => ({ ...toContentPath(row), assigned: row.assigned }))

        return Option.some({ ...head.value, questionId, paths })
      }, toContentCatalogueReadError),
      revisions: Effect.fn('WrittenCatalogueReader.revisions')(function* (questionId, page) {
        return yield* statements.paginateRevisions(questionId, page)
      }, toContentCatalogueReadError),
      revision: Effect.fn('WrittenCatalogueReader.revision')(function* (questionId, revisionId) {
        const head = yield* statements.findRevision({ questionId, revisionId })

        if (Option.isNone(head)) {
          return Option.none()
        }

        const answers = yield* statements.findRevisionAnswers(revisionId)
        const references = yield* catalogueStatements.findWrittenRevisionReferences(revisionId)

        return Option.some({ ...head.value, answers, references })
      }, toContentCatalogueReadError),
      pathChanges: Effect.fn('WrittenCatalogueReader.pathChanges')(function* (questionId, page) {
        return yield* statements.paginatePathChanges(questionId, page)
      }, toContentCatalogueReadError),
      workItems: Effect.fn('WrittenCatalogueReader.workItems')((questionId, page) =>
        pageLinkedWorkItems(catalogueStatements, writtenQuestionRevision, questionId, page),
      ),
    })
  }),
)
