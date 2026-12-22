import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { toContentCatalogueReadError } from '~backend/modules/content-catalogue/application/Errors.js'

import { WrittenCatalogueReader } from '../application/WrittenCatalogueReader.js'
import { pageLinkedWorkItems, toContentPath } from './SqlCatalogueSharedReader.js'
import { makeCatalogueStatements } from './CatalogueStatements.js'
import { makeWrittenCatalogueStatements } from './WrittenCatalogueStatements.js'

export const layer = Layer.effect(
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
