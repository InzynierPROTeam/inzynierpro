import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  OralCategoryPosition,
  OralQuestionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import {
  OralQuestionCategoryId,
  OralStudyGroup,
  remainingOralQuestions,
  PathOralCategoryPosition,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Option, Schema } from 'effect'
import { type SqlClient, SqlSchema, type Statement } from 'effect/sql'
import { confirmedExamReports } from '~backend/database/tables/editorial-work.js'
import {
  availableOralQuestions,
  oralQuestionCategories,
  oralQuestions,
  oralSubcategories,
  oralRevisions,
  pathOralCategories,
  pathOralQuestions,
} from '~backend/database/tables/learning-content.js'
import {
  oralFavoriteQuestions,
  oralLearningRounds,
  oralQuestionCoverage,
  oralQuestionNotes,
} from '~backend/database/tables/oral-study.js'
import { LearningRoundNumber, LearningRoundProgress } from '~backend/modules/learning/public.js'
import { cursorQuery } from '~backend/runtime/database/CursorPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

import { CategoryQuestionPool, StudyGroupPool } from '../../domain/StudyMaterial.js'

const paths = pathOralQuestions.as('pq')

const pathCategories = pathOralCategories.as('pc')

const questions = oralQuestions.as('q')

const children = oralSubcategories.as('child')

const categories = oralQuestionCategories.as('c')

const revisions = oralRevisions.as('r')

const available = availableOralQuestions.as('aq')

const coverage = oralQuestionCoverage.as('cv')

const coveredRevisions = oralRevisions.as('cr')

const regionalLinks = confirmedExamReports.as('l')

const favorites = oralFavoriteQuestions.as('f')

const notes = oralQuestionNotes.as('n')

const categoryPool = Table.select({
  id: categories.id,
  name: categories.name,
  position: pathCategories.position,
  availableQuestionCount: Table.expression(QuestionCount)`COUNT(${available.revisionId})::integer`,
  completedQuestionCount: Table.expression(QuestionCount)`COUNT(${coveredRevisions.id})::integer`,
})

export const OralCategoryRow = Schema.Struct({
  ...CategoryQuestionPool.fields,
  position: PathOralCategoryPosition,
})

export const CategoryQuestionRow = Schema.Struct({
  questionId: OralQuestionId,
  body: RichContent,
  isFavorite: Schema.Boolean,
  hasNote: Schema.Boolean,
  position: OralCategoryPosition,
})

const listedQuestion = Table.select({
  questionId: available.questionId,
  ...revisions.pick('body'),
})

const sessionCandidate = Table.select({
  questionId: available.questionId,
  oralRevisionId: available.revisionId,
})

const PathLearner = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

const RoundScope = Schema.Struct({
  ...PathLearner.fields,
  round: LearningRoundNumber,
  reportedIn: Schema.Option(DistrictChamberId),
})

export const reportedInChamber = (
  sql: SqlClient.SqlClient,
  questionId: Table.Column,
  reportedIn: Option.Option<string>,
) =>
  Option.match(reportedIn, {
    onNone: () => sql`TRUE`,
    onSome: id => sql`
      EXISTS (
        SELECT 1
        FROM ${regionalLinks}
        WHERE ${regionalLinks.questionId} = ${questionId}
          AND ${regionalLinks.districtChamberId} = ${id}
      )
    `,
  })

export const makeMaterialReadStatements = (sql: SqlClient.SqlClient) => {
  const roundCoverage = (userId: string, round: number | Statement.Fragment) => sql`
    LEFT JOIN ${coverage} ON ${coverage.userId} = ${userId}
      AND ${coverage.qualificationPathId} = ${available.qualificationPathId}
      AND ${coverage.questionId} = ${available.questionId}
      AND ${coverage.roundNumber} = ${round}
    LEFT JOIN ${coveredRevisions} ON ${coveredRevisions.id} = ${coverage.oralRevisionId}
      AND ${coveredRevisions.substantiveRevisionId} = ${available.substantiveRevisionId}
  `

  const availableQuestions = (
    { userId, pathId, round, reportedIn }: typeof RoundScope.Encoded,
    joins = sql``,
  ) =>
    sql`
      FROM ${available}
      JOIN ${pathCategories} ON ${pathCategories.qualificationPathId} = ${available.qualificationPathId}
        AND ${pathCategories.categoryId} = ${available.categoryId}
      JOIN ${categories} ON ${categories.id} = ${available.categoryId}
      ${joins}
      ${roundCoverage(userId, round)}
      WHERE ${available.qualificationPathId} = ${pathId}
        AND ${reportedInChamber(sql, available.questionId, reportedIn)}
    `

  return {
    paginateCategories: cursorQuery(sql, {
      Request: RoundScope,
      Result: OralCategoryRow,
      key: Schema.Struct({ position: PathOralCategoryPosition }),
      order: [['position', pathCategories.position, 'asc']],
      rows: (scope, window) => sql`
        SELECT ${categoryPool.columns}
        ${availableQuestions(scope)}
          AND ${window.after}
        GROUP BY ${categories.id}, ${pathCategories.position}
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
    paginateCategoryQuestions: cursorQuery(sql, {
      Request: Schema.Struct({ ...PathLearner.fields, categoryId: OralQuestionCategoryId }),
      Result: CategoryQuestionRow,
      key: Schema.Struct({ position: OralCategoryPosition }),
      order: [['position', available.categoryPosition, 'asc']],
      rows: ({ userId, pathId, categoryId }, window) => sql`
        SELECT ${listedQuestion.columns},
          EXISTS (
            SELECT 1
            FROM ${favorites}
            WHERE ${favorites.userId} = ${userId}
              AND ${favorites.questionId} = ${available.questionId}
          ) AS is_favorite,
          EXISTS (
            SELECT 1
            FROM ${notes}
            WHERE ${notes.userId} = ${userId}
              AND ${notes.questionId} = ${available.questionId}
          ) AS has_note,
          ${available.categoryPosition} AS position
        FROM ${available}
        JOIN ${revisions} ON ${revisions.id} = ${available.revisionId}
        WHERE ${sql.and([
          sql`${available.qualificationPathId} = ${pathId}`,
          sql`${available.categoryId} = ${categoryId}`,
          window.after,
        ])}
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
    findPathPresence: SqlSchema.findOne({
      Request: Schema.Struct({ pathId: QualificationPathId, questionId: OralQuestionId }),
      Result: Schema.Struct({ present: Schema.Boolean }),
      execute: ({ pathId, questionId }) => sql`
        SELECT EXISTS (
          SELECT 1
          FROM ${paths}
          JOIN ${questions} ON ${questions.id} = ${paths.questionId}
          JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
            AND ${revisions.publishedAt} IS NOT NULL
          WHERE ${paths.qualificationPathId} = ${pathId}
            AND ${paths.questionId} = ${questionId}
        ) AS present
      `,
    }),
    findLearningRound: SqlSchema.findOne({
      Request: PathLearner,
      Result: LearningRoundProgress,
      execute: ({ userId, pathId }) => sql`
        WITH lr AS (
          SELECT COALESCE(
            (
              SELECT ${oralLearningRounds.roundNumber}
              FROM ${oralLearningRounds}
              WHERE ${oralLearningRounds.userId} = ${userId}
                AND ${oralLearningRounds.qualificationPathId} = ${pathId}
              LIMIT 1
            ),
            1
          ) AS round
        )
        SELECT lr.round, COUNT(${available.revisionId})::integer AS question_count, COUNT(${coveredRevisions.id})::integer AS covered_question_count
        FROM lr
        LEFT JOIN ${available} ON ${available.qualificationPathId} = ${pathId}
        ${roundCoverage(userId, sql`lr.round`)}
        GROUP BY lr.round
      `,
    }),
    findCategory: SqlSchema.findOneOption({
      Request: Schema.Struct({ ...RoundScope.fields, categoryId: OralQuestionCategoryId }),
      Result: OralCategoryRow,
      execute: ({ categoryId, ...scope }) => sql`
        SELECT ${categoryPool.columns}
        ${availableQuestions(scope)}
          AND ${categories.id} = ${categoryId}
        GROUP BY ${categories.id}, ${pathCategories.position}
        LIMIT 1
      `,
    }),
    findNextCategory: SqlSchema.findOneOption({
      Request: Schema.Struct({
        ...RoundScope.fields,
        fromCategoryId: Schema.Option(OralQuestionCategoryId),
        skipsStartCategory: Schema.Boolean,
      }),
      Result: OralCategoryRow,
      execute: ({ fromCategoryId, skipsStartCategory, ...scope }) => {
        const isCovered = sql`COUNT(${available.revisionId}) <= COUNT(${coveredRevisions.id})`

        const order = sql.csv([
          isCovered,
          ...Option.match(fromCategoryId, {
            onNone: () => [],
            onSome: id => {
              const start = sql`(
                SELECT ${pathOralCategories.position}
                FROM ${pathOralCategories}
                WHERE ${pathOralCategories.qualificationPathId} = ${scope.pathId}
                  AND ${pathOralCategories.categoryId} = ${id}
              )`

              const atOrBefore = sql`${pathCategories.position} <= ${start}`

              return [
                skipsStartCategory
                  ? atOrBefore
                  : sql`CASE WHEN ${isCovered} THEN ${atOrBefore} ELSE ${pathCategories.position} < ${start} END`,
              ]
            },
          }),
          sql`${pathCategories.position}`,
        ])

        return sql`
          SELECT ${categoryPool.columns}
          ${availableQuestions(scope)}
          GROUP BY ${categories.id}, ${pathCategories.position}
          ORDER BY ${order}
          LIMIT 1
        `
      },
    }),
    findGroups: SqlSchema.findAll({
      Request: Schema.Struct({ ...RoundScope.fields, categoryId: OralQuestionCategoryId }),
      Result: StudyGroupPool,
      execute: ({ categoryId, ...scope }) => sql`
        SELECT ${children.id}, ${children.name},
          COUNT(DISTINCT ${available.questionId})::integer AS available_question_count,
          COUNT(DISTINCT ${available.questionId}) FILTER (WHERE ${coveredRevisions.id} IS NOT NULL)::integer AS completed_question_count
        ${availableQuestions(
          scope,
          sql`
          JOIN ${questions} ON ${questions.id} = ${available.questionId}
          LEFT JOIN ${children} ON ${children.id} = ${questions.subcategoryId}
            AND ${children.categoryId} = ${available.categoryId}
        `,
        )}
          AND ${available.categoryId} = ${categoryId}
        GROUP BY ${children.id}
        ORDER BY ${children.position} NULLS LAST
      `,
    }),
    findSessionCandidates: SqlSchema.findAll({
      Request: Schema.Struct({
        ...RoundScope.fields,
        categoryId: OralQuestionCategoryId,
        limit: QuestionCount,
        group: Schema.Option(OralStudyGroup),
      }),
      Result: sessionCandidate.Result,
      execute: ({ categoryId, limit, group, ...scope }) => sql`
        SELECT ${sessionCandidate.columns}
        ${availableQuestions(
          scope,
          sql`
          JOIN ${questions} ON ${questions.id} = ${available.questionId}
          JOIN ${revisions} ON ${revisions.id} = ${available.revisionId}
        `,
        )}
          AND ${available.categoryId} = ${categoryId}
          AND ${Option.match(group, {
            onNone: () => sql`TRUE`,
            onSome: id =>
              id === remainingOralQuestions
                ? sql`${questions.subcategoryId} IS NULL`
                : sql`${questions.subcategoryId} = ${id}`,
          })}
        ORDER BY ${coveredRevisions.id} IS NOT NULL,
          study_importance(${revisions.classification}, ${available.qualificationPathId}) DESC,
          study_report_count(${available.questionId}) DESC, RANDOM()
        LIMIT ${limit}
      `,
    }),
  }
}
