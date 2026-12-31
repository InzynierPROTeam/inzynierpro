import { oralQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { OralCatalogueReader } from '../../application/ports/OralCatalogueReader.js'
import { makeCatalogueStatements, toContentPath } from './CatalogueReadStatements.js'
import { makeOralCatalogueStatements } from './OralCatalogueReadStatements.js'

export const layer = Layer.effect(
  OralCatalogueReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeOralCatalogueStatements(sql)
    const catalogueStatements = makeCatalogueStatements(sql)

    return OralCatalogueReader.of({
      questions: Effect.fn('ContentCatalogue.SqlOralCatalogueReader.questions')(function* (filter) {
        return yield* statements.paginateQuestions(filter, filter)
      }, InfrastructureError.wrap('OralCatalogueReader')),
      question: Effect.fn('ContentCatalogue.SqlOralCatalogueReader.question')(function* (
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
              categoryId: head.value.categoryId,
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
      }, InfrastructureError.wrap('OralCatalogueReader')),
      revisions: Effect.fn('ContentCatalogue.SqlOralCatalogueReader.revisions')(function* (
        questionId,
        page,
      ) {
        return yield* statements.paginateRevisions(questionId, page)
      }, InfrastructureError.wrap('OralCatalogueReader')),
      revision: Effect.fn('ContentCatalogue.SqlOralCatalogueReader.revision')(function* (
        questionId,
        revisionId,
      ) {
        const head = yield* statements.findRevision({ questionId, revisionId })

        if (Option.isNone(head)) {
          return Option.none()
        }

        const references = yield* catalogueStatements.findOralRevisionReferences(revisionId)

        return Option.some({ ...head.value, references })
      }, InfrastructureError.wrap('OralCatalogueReader')),
      structureChanges: Effect.fn('ContentCatalogue.SqlOralCatalogueReader.structureChanges')(
        function* (questionId, page) {
          return yield* statements.paginateStructureChanges(questionId, page)
        },
        InfrastructureError.wrap('OralCatalogueReader'),
      ),
      workItems: Effect.fn('ContentCatalogue.SqlOralCatalogueReader.workItems')(function* (
        questionId,
        page,
      ) {
        return yield* catalogueStatements.paginateWorkItems(
          { kind: oralQuestionRevision, questionId },
          page,
        )
      }, InfrastructureError.wrap('OralCatalogueReader')),
      regionalLinks: Effect.fn('ContentCatalogue.SqlOralCatalogueReader.regionalLinks')(function* (
        questionId,
        page,
      ) {
        return yield* statements.paginateRegionalLinks(questionId, page)
      }, InfrastructureError.wrap('OralCatalogueReader')),
      chambers: Effect.fn('ContentCatalogue.SqlOralCatalogueReader.chambers')(function* (filter) {
        return yield* statements.paginateChambers(filter, filter)
      }, InfrastructureError.wrap('OralCatalogueReader')),
      categories: Effect.fn('ContentCatalogue.SqlOralCatalogueReader.categories')(function* (
        filter,
      ) {
        const categories = yield* statements.paginateCategories(filter, filter)

        const categoryIds = categories.data.map(category => category.id)

        const paths = Arr.isReadonlyArrayNonEmpty(categoryIds)
          ? yield* statements.findCategoryPaths(categoryIds)
          : []

        return mapOffsetPage(categories, category => ({
          ...category,
          paths: paths.filter(path => path.categoryId === category.id).map(toContentPath),
        }))
      }, InfrastructureError.wrap('OralCatalogueReader')),
    })
  }),
)
