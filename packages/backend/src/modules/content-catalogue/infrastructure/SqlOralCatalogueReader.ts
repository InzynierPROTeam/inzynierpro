import { oralQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapOffsetPage } from '~backend/database/OffsetPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { OralCatalogueReader } from '../application/OralCatalogueReader.js'
import { makeCatalogueStatements } from './CatalogueStatements.js'
import { makeOralCatalogueStatements } from './OralCatalogueStatements.js'
import { pageLinkedWorkItems, toContentPath } from './SqlCatalogueSharedReader.js'

export const layer = Layer.effect(
  OralCatalogueReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeOralCatalogueStatements(sql)
    const catalogueStatements = makeCatalogueStatements(sql)

    return OralCatalogueReader.of({
      questions: Effect.fn('OralCatalogueReader.questions')(function* (filter) {
        const order = filter.categoryId
          ? ({ sortBy: 'position', sortDirection: 'asc' } as const)
          : {}

        return yield* statements.paginateQuestions(filter, { ...filter, ...order })
      }, InfrastructureError.wrap('OralCatalogueReader')),
      question: Effect.fn('OralCatalogueReader.question')(function* (questionId) {
        const head = yield* statements.findQuestion(questionId)

        if (Option.isNone(head)) {
          return Option.none()
        }

        const assignments = yield* statements.findAssignments({
          questionId,
          categoryId: head.value.categoryId,
        })

        const paths = assignments.map(row => ({ ...toContentPath(row), assigned: row.assigned }))

        return Option.some({ ...head.value, questionId, paths })
      }, InfrastructureError.wrap('OralCatalogueReader')),
      revisions: Effect.fn('OralCatalogueReader.revisions')(function* (questionId, page) {
        return yield* statements.paginateRevisions(questionId, page)
      }, InfrastructureError.wrap('OralCatalogueReader')),
      revision: Effect.fn('OralCatalogueReader.revision')(function* (questionId, revisionId) {
        const head = yield* statements.findRevision({ questionId, revisionId })

        if (Option.isNone(head)) {
          return Option.none()
        }

        const references = yield* catalogueStatements.findOralRevisionReferences(revisionId)

        return Option.some({ ...head.value, references })
      }, InfrastructureError.wrap('OralCatalogueReader')),
      structureChanges: Effect.fn('OralCatalogueReader.structureChanges')(function* (
        questionId,
        page,
      ) {
        return yield* statements.paginateStructureChanges(questionId, page)
      }, InfrastructureError.wrap('OralCatalogueReader')),
      workItems: Effect.fn('OralCatalogueReader.workItems')((questionId, page) =>
        pageLinkedWorkItems(catalogueStatements, oralQuestionRevision, questionId, page),
      ),
      regionalLinks: Effect.fn('OralCatalogueReader.regionalLinks')(function* (questionId, page) {
        return yield* statements.paginateRegionalLinks(questionId, page)
      }, InfrastructureError.wrap('OralCatalogueReader')),
      chambers: Effect.fn('OralCatalogueReader.chambers')(function* (filter) {
        return yield* statements.paginateChambers(filter, filter)
      }, InfrastructureError.wrap('OralCatalogueReader')),
      categories: Effect.fn('OralCatalogueReader.categories')(function* (filter) {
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
