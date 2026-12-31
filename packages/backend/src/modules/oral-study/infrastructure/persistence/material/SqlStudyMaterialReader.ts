import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { StudyMaterialReader } from '../../../application/ports/StudyMaterialReader.js'
import type { CategoryQuestion, CategoryQuestionPool } from '../../../domain/StudyMaterial.js'
import {
  type CategoryQuestionRow,
  makeMaterialReadStatements,
  type OralCategoryRow,
} from '../MaterialReadStatements.js'

const toCategoryPool = ({
  position: _position,
  ...pool
}: typeof OralCategoryRow.Type): CategoryQuestionPool => pool

const toCategoryQuestion = ({
  position: _position,
  ...question
}: typeof CategoryQuestionRow.Type): CategoryQuestion => question

export const layer = Layer.effect(
  StudyMaterialReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeMaterialReadStatements(sql)

    return StudyMaterialReader.of({
      isPathQuestion: Effect.fn('OralStudy.SqlStudyMaterialReader.isPathQuestion')(function* (
        pathId,
        questionId,
      ) {
        const { present } = yield* statements.findPathPresence({ pathId, questionId })

        return present
      }, InfrastructureError.wrap('StudyMaterialReader')),
      learningRound: Effect.fn('OralStudy.SqlStudyMaterialReader.learningRound')(
        (userId, pathId) => statements.findLearningRound({ userId, pathId }),
        InfrastructureError.wrap('StudyMaterialReader'),
      ),
      categories: Effect.fn('OralStudy.SqlStudyMaterialReader.categories')(function* (
        userId,
        pathId,
        round,
        req,
      ) {
        const page = yield* statements.paginateCategories(
          { userId, pathId, round, reportedIn: Option.none() },
          req,
        )

        return mapCursorPage(page, toCategoryPool)
      }, InfrastructureError.wrap('StudyMaterialReader')),
      categoryQuestions: Effect.fn('OralStudy.SqlStudyMaterialReader.categoryQuestions')(function* (
        userId,
        pathId,
        categoryId,
        req,
      ) {
        const page = yield* statements.paginateCategoryQuestions(
          { userId, pathId, categoryId },
          req,
        )

        return mapCursorPage(page, toCategoryQuestion)
      }, InfrastructureError.wrap('StudyMaterialReader')),
      category: Effect.fn('OralStudy.SqlStudyMaterialReader.category')(function* (
        userId,
        pathId,
        round,
        categoryId,
        reportedIn,
      ) {
        const found = yield* statements.findCategory({
          userId,
          pathId,
          round,
          categoryId,
          reportedIn,
        })

        return Option.map(found, toCategoryPool)
      }, InfrastructureError.wrap('StudyMaterialReader')),
      nextCategory: Effect.fn('OralStudy.SqlStudyMaterialReader.nextCategory')(function* (
        userId,
        pathId,
        continuation,
        reportedIn,
      ) {
        const found = yield* statements.findNextCategory({
          userId,
          pathId,
          ...continuation,
          reportedIn,
        })

        return Option.map(found, toCategoryPool)
      }, InfrastructureError.wrap('StudyMaterialReader')),
      groups: Effect.fn('OralStudy.SqlStudyMaterialReader.groups')(function* (
        userId,
        pathId,
        round,
        categoryId,
        reportedIn,
      ) {
        const groups = yield* statements.findGroups({
          userId,
          pathId,
          round,
          categoryId,
          reportedIn,
        })

        return groups.some(group => Option.isSome(group.id)) ? groups : []
      }, InfrastructureError.wrap('StudyMaterialReader')),
      sessionCandidates: Effect.fn('OralStudy.SqlStudyMaterialReader.sessionCandidates')(
        (userId, pathId, round, categoryId, limit, reportedIn, group) =>
          statements.findSessionCandidates({
            userId,
            pathId,
            round,
            categoryId,
            limit,
            group,
            reportedIn,
          }),
        InfrastructureError.wrap('StudyMaterialReader'),
      ),
    })
  }),
)
