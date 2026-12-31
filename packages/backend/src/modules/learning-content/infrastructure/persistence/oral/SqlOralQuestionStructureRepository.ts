import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { OralQuestionStructureRepository } from '../../../application/ports/OralQuestionStructureRepository.js'
import { makeOralQuestionStructureStatements } from './OralQuestionStructureStatements.js'

export const layer = Layer.effect(
  OralQuestionStructureRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeOralQuestionStructureStatements(sql)

    return OralQuestionStructureRepository.of({
      lockQuestionCategory: Effect.fn(
        'LearningContent.SqlOralQuestionStructureRepository.lockQuestionCategory',
      )(function* (questionId) {
        return Option.isSome(yield* statements.lockQuestionCategory(questionId))
      }, InfrastructureError.wrap('OralQuestionStructureRepository')),
      hasChild: Effect.fn('LearningContent.SqlOralQuestionStructureRepository.hasChild')(
        (categoryId, subcategoryId) =>
          statements
            .findChild({ categoryId, subcategoryId })
            .pipe(
              Effect.map(Option.isSome),
              InfrastructureError.wrap('OralQuestionStructureRepository'),
            ),
      ),
      lockCategory: Effect.fn('LearningContent.SqlOralQuestionStructureRepository.lockCategory')(
        function* (categoryId) {
          return Option.isSome(yield* statements.lockCategory(categoryId))
        },
        InfrastructureError.wrap('OralQuestionStructureRepository'),
      ),
      pathIdsWithCategory: Effect.fn(
        'LearningContent.SqlOralQuestionStructureRepository.pathIdsWithCategory',
      )(function* (categoryId) {
        const rows = yield* statements.findCategoryPaths(categoryId)

        return rows.map(row => row.pathId)
      }, InfrastructureError.wrap('OralQuestionStructureRepository')),
      assignedPathIds: Effect.fn(
        'LearningContent.SqlOralQuestionStructureRepository.assignedPathIds',
      )(function* (questionId) {
        const rows = yield* statements.findAssignedPaths(questionId)

        return rows.map(row => row.pathId)
      }, InfrastructureError.wrap('OralQuestionStructureRepository')),
      pathNames: Effect.fn('LearningContent.SqlOralQuestionStructureRepository.pathNames')(
        function* (pathIds) {
          if (pathIds.length === 0) {
            return []
          }

          return yield* statements.findPathNames(pathIds)
        },
        InfrastructureError.wrap('OralQuestionStructureRepository'),
      ),
      assignPaths: Effect.fn('LearningContent.SqlOralQuestionStructureRepository.assignPaths')(
        function* (questionId, categoryId, pathIds) {
          for (const pathId of pathIds) {
            yield* statements.assignPath({ qualificationPathId: pathId, categoryId, questionId })
          }
        },
        InfrastructureError.wrap('OralQuestionStructureRepository'),
      ),
      unassignPaths: Effect.fn('LearningContent.SqlOralQuestionStructureRepository.unassignPaths')(
        function* (questionId, pathIds) {
          for (const pathId of pathIds) {
            yield* statements.unassignPath({ questionId, pathId })
          }
        },
        InfrastructureError.wrap('OralQuestionStructureRepository'),
      ),
      moveQuestion: Effect.fn('LearningContent.SqlOralQuestionStructureRepository.moveQuestion')(
        ({ id, categoryId }, move) => statements.moveQuestions({ id, categoryId, ...move }),
        InfrastructureError.wrap('OralQuestionStructureRepository'),
      ),
      regionalLinkContext: Effect.fn(
        'LearningContent.SqlOralQuestionStructureRepository.regionalLinkContext',
      )(function* (link) {
        return yield* statements.findRegionalLinkContext({
          ...link,
          examSessionId: link.examSessionId ?? Option.none(),
        })
      }, InfrastructureError.wrap('OralQuestionStructureRepository')),
      addRegionalLink: Effect.fn(
        'LearningContent.SqlOralQuestionStructureRepository.addRegionalLink',
      )(function* (link) {
        yield* statements.addRegionalLink({
          questionId: link.questionId,
          districtChamberId: link.districtChamberId,
          sourceKind: link.sourceKind,
          examSessionId: link.examSessionId ?? Option.none(),
          recalledQuestionSetId: link.recalledSetId,
        })
      }, InfrastructureError.wrap('OralQuestionStructureRepository')),
      removeRegionalLink: Effect.fn(
        'LearningContent.SqlOralQuestionStructureRepository.removeRegionalLink',
      )(function* (questionId, linkId) {
        const chamber = yield* statements.removeRegionalLink({ questionId, linkId })

        return Option.map(chamber, value => value.name)
      }, InfrastructureError.wrap('OralQuestionStructureRepository')),
      addStructureChange: Effect.fn(
        'LearningContent.SqlOralQuestionStructureRepository.addStructureChange',
      )(function* (change) {
        yield* statements.addStructureChange({
          questionId: change.questionId,
          actorId: Option.some(change.actorId),
          changedAt: change.changedAt,
          kind: change.kind,
          label: Option.fromUndefinedOr(change.label),
          previousPosition: Option.fromUndefinedOr(change.previousPosition),
          position: Option.fromUndefinedOr(change.position),
        })
      }, InfrastructureError.wrap('OralQuestionStructureRepository')),
    })
  }),
)
