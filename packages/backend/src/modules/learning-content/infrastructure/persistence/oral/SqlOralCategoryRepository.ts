import { PathOralCategoryPosition } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { Array, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { OralCategoryRepository } from '../../../application/ports/OralCategoryRepository.js'
import { makeOralCategoryReadStatements } from './OralCategoryReadStatements.js'
import { makeOralCategoryWriteStatements } from './OralCategoryWriteStatements.js'

export const layer = Layer.effect(
  OralCategoryRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeOralCategoryWriteStatements(sql)

    const reads = makeOralCategoryReadStatements(sql)

    return OralCategoryRepository.of({
      appendChild: Effect.fn('LearningContent.SqlOralCategoryRepository.appendChild')(
        (categoryId, name) =>
          statements
            .appendChild({ categoryId, name })
            .pipe(InfrastructureError.wrap('OralCategoryRepository')),
      ),
      documentRoot: Effect.fn('LearningContent.SqlOralCategoryRepository.documentRoot')(function* (
        kind,
        documentId,
        name,
      ) {
        const root = yield* statements.insertDocument({
          documentId,
          name,
          kind,
        })

        for (const { qualificationPathId: pathId } of yield* reads.findScope(documentId)) {
          yield* statements.lockPathAssignments(pathId)
          yield* statements.insertAssignment({ pathId, categoryId: root.id })
        }

        return root
      }, InfrastructureError.wrap('OralCategoryRepository')),
      create: Effect.fn('LearningContent.SqlOralCategoryRepository.create')(
        ({ name, description }) =>
          statements.insert({ name, description: Option.getOrNull(description) }),
        InfrastructureError.wrap('OralCategoryRepository'),
      ),
      lock: Effect.fn('LearningContent.SqlOralCategoryRepository.lock')(
        id => statements.lockCategory(id).pipe(Effect.map(Array.isReadonlyArrayNonEmpty)),
        InfrastructureError.wrap('OralCategoryRepository'),
      ),
      lockPath: Effect.fn('LearningContent.SqlOralCategoryRepository.lockPath')(
        pathId => statements.lockPathAssignments(pathId),
        InfrastructureError.wrap('OralCategoryRepository'),
      ),
      edit: Effect.fn('LearningContent.SqlOralCategoryRepository.edit')(
        (id, { name, description }) =>
          statements.update({ id, name, description: Option.getOrNull(description) }),
        InfrastructureError.wrap('OralCategoryRepository'),
      ),
      isUsed: Effect.fn('LearningContent.SqlOralCategoryRepository.isUsed')(
        id => statements.findUse(id).pipe(Effect.map(Array.isReadonlyArrayNonEmpty)),
        InfrastructureError.wrap('OralCategoryRepository'),
      ),
      remove: Effect.fn('LearningContent.SqlOralCategoryRepository.remove')(
        id =>
          statements
            .deleteCategoryAssignments(id)
            .pipe(Effect.andThen(statements.deleteCategory(id))),
        InfrastructureError.wrap('OralCategoryRepository'),
      ),
      pathIds: Effect.fn('LearningContent.SqlOralCategoryRepository.pathIds')(
        id =>
          statements
            .findPathIds(id)
            .pipe(Effect.map(rows => rows.map(row => row.qualificationPathId))),
        InfrastructureError.wrap('OralCategoryRepository'),
      ),
      assign: Effect.fn('LearningContent.SqlOralCategoryRepository.assign')(
        (pathId, categoryId) => statements.insertAssignment({ pathId, categoryId }),
        InfrastructureError.wrap('OralCategoryRepository'),
      ),
      unassign: Effect.fn('LearningContent.SqlOralCategoryRepository.unassign')(
        (pathId, categoryId) =>
          statements
            .deleteQuestionAssignments({ pathId, categoryId })
            .pipe(Effect.andThen(statements.deleteAssignment({ pathId, categoryId }))),
        InfrastructureError.wrap('OralCategoryRepository'),
      ),
      pathCategoryIds: Effect.fn('LearningContent.SqlOralCategoryRepository.pathCategoryIds')(
        pathId =>
          statements
            .findPathCategoryIds(pathId)
            .pipe(Effect.map(rows => rows.map(row => row.categoryId))),
        InfrastructureError.wrap('OralCategoryRepository'),
      ),
      reorder: Effect.fn('LearningContent.SqlOralCategoryRepository.reorder')(
        (pathId, ids) =>
          Effect.forEach(
            ids,
            (categoryId, index) =>
              statements.updatePosition({
                pathId,
                categoryId,
                position: PathOralCategoryPosition.make(index + 1),
              }),
            { discard: true },
          ),
        InfrastructureError.wrap('OralCategoryRepository'),
      ),
    })
  }),
)
