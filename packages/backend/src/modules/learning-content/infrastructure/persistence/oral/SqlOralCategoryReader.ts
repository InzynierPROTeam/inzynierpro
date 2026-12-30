import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { OralCategoryReader } from '../../../application/ports/OralCategoryReader.js'
import { makeOralCategoryReadStatements } from './OralCategoryReadStatements.js'

export const layer = Layer.effect(
  OralCategoryReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeOralCategoryReadStatements(sql)

    const readCategories = Effect.gen(function* () {
      const categories = yield* statements.findCategories()
      const assignments = yield* statements.findAssignments()

      const children = Map.groupBy(yield* statements.findChildren(), child => child.categoryId)
      const paths = Map.groupBy(assignments, assignment => assignment.categoryId)

      return categories.map(category => ({
        ...category,
        documentTitle: Option.fromNullOr(category.documentTitle),
        children: children.get(category.id) ?? [],
        paths: (paths.get(category.id) ?? []).map(({ qualificationPathId, position }) => ({
          pathId: qualificationPathId,
          position,
        })),
      }))
    })

    return OralCategoryReader.of({
      categories: readCategories.pipe(
        InfrastructureError.wrap('OralCategoryReader'),
        Effect.withSpan('LearningContent.SqlOralCategoryReader.categories'),
      ),
    })
  }),
)
