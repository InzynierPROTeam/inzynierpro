import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  OralCategoryPosition,
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import {
  OralQuestionCategoryId,
  PathOralCategoryPosition,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Option, Schema } from 'effect'
import { type SqlClient, SqlSchema, type Statement } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import {
  oralQuestionCategories,
  oralQuestionRegionalLinks,
  oralQuestions,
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
import { cursorQuery } from '~backend/database/CursorPagination.js'
import {
  LearningRoundNumber,
  LearningRoundProgress,
} from '~backend/modules/learning/domain/LearningRoundModel.js'
import { OralCategoryQuestionPool } from '~backend/modules/oral-study/domain/OralCategoryModel.js'

const paths = pathOralQuestions.as('pq')

const pathCategories = pathOralCategories.as('pc')

const questions = oralQuestions.as('q')

const categories = oralQuestionCategories.as('c')

const revisions = oralRevisions.as('r')

const coverage = oralQuestionCoverage.as('cv')

const coveredRevisions = oralRevisions.as('cr')

const regionalLinks = oralQuestionRegionalLinks.as('l')

const favorites = oralFavoriteQuestions.as('f')

const notes = oralQuestionNotes.as('n')

const categoryPool = Table.select({
  id: categories.id,
  name: categories.name,
  position: pathCategories.position,
  availableQuestionCount: Table.expression(QuestionCount)`COUNT(${revisions.id})::integer`,
  completedQuestionCount: Table.expression(QuestionCount)`COUNT(${coveredRevisions.id})::integer`,
})

export const OralCategoryRow = Schema.Struct({
  ...OralCategoryQuestionPool.fields,
  position: PathOralCategoryPosition,
})

export const CategoryQuestionRow = Schema.Struct({
  questionId: OralQuestionId,
  body: RichContent,
  isFavorite: Schema.Boolean,
  hasNote: Schema.Boolean,
  position: OralCategoryPosition,
})

const listedQuestion = Table.select({ questionId: questions.id, ...revisions.pick('body') })

const sessionCandidate = Table.select({
  questionId: questions.id,
  oralRevisionId: revisions.id,
})

const PathLearner = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

const RoundScope = Schema.Struct({
  ...PathLearner.fields,
  round: LearningRoundNumber,
  reportedIn: Schema.Option(DistrictChamberId),
})

export const reportedInChamber = (sql: SqlClient.SqlClient, reportedIn: Option.Option<string>) =>
  Option.match(reportedIn, {
    onNone: () => sql`TRUE`,
    onSome: id => sql`
      EXISTS (
        SELECT 1
        FROM ${regionalLinks}
        WHERE ${regionalLinks.questionId} = ${questions.id}
          AND ${regionalLinks.districtChamberId} = ${id}
      )
    `,
  })

export const makeMaterialStatements = (sql: SqlClient.SqlClient) => {
  const roundCoverage = (userId: string, round: number | Statement.Fragment) => sql`
    LEFT JOIN ${coverage} ON ${coverage.userId} = ${userId}
      AND ${coverage.qualificationPathId} = ${paths.qualificationPathId}
      AND ${coverage.questionId} = ${questions.id}
      AND ${coverage.roundNumber} = ${round}
    LEFT JOIN ${coveredRevisions} ON ${coveredRevisions.id} = ${coverage.oralRevisionId}
      AND ${coveredRevisions.substantiveRevisionId} = ${revisions.substantiveRevisionId}
  `

  const availableQuestions = ({ userId, pathId, round, reportedIn }: typeof RoundScope.Encoded) =>
    sql`
      FROM ${paths}
      JOIN ${pathCategories} ON ${pathCategories.qualificationPathId} = ${paths.qualificationPathId}
        AND ${pathCategories.categoryId} = ${paths.categoryId}
      JOIN ${questions} ON ${questions.id} = ${paths.questionId}
      JOIN ${categories} ON ${categories.id} = ${paths.categoryId}
      JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
        AND ${revisions.publishedAt} IS NOT NULL
        AND ${revisions.withdrawnAt} IS NULL
      ${roundCoverage(userId, round)}
      WHERE ${paths.qualificationPathId} = ${pathId}
        AND ${reportedInChamber(sql, reportedIn)}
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
      order: [['position', questions.categoryPosition, 'asc']],
      rows: ({ userId, pathId, categoryId }, window) => sql`
        SELECT ${listedQuestion.columns},
          EXISTS (
            SELECT 1
            FROM ${favorites}
            WHERE ${favorites.userId} = ${userId}
              AND ${favorites.questionId} = ${questions.id}
          ) AS is_favorite,
          EXISTS (
            SELECT 1
            FROM ${notes}
            WHERE ${notes.userId} = ${userId}
              AND ${notes.questionId} = ${questions.id}
          ) AS has_note,
          ${questions.categoryPosition} AS position
        FROM ${paths}
        JOIN ${questions} ON ${questions.id} = ${paths.questionId}
        JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
          AND ${revisions.publishedAt} IS NOT NULL
          AND ${revisions.withdrawnAt} IS NULL
        WHERE ${sql.and([
          sql`${paths.qualificationPathId} = ${pathId}`,
          sql`${paths.categoryId} = ${categoryId}`,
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
        SELECT lr.round, COUNT(${revisions.id})::integer AS question_count, COUNT(${coveredRevisions.id})::integer AS covered_question_count
        FROM lr
        LEFT JOIN ${paths} ON ${paths.qualificationPathId} = ${pathId}
        LEFT JOIN ${questions} ON ${questions.id} = ${paths.questionId}
        LEFT JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
          AND ${revisions.publishedAt} IS NOT NULL
          AND ${revisions.withdrawnAt} IS NULL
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
        const isCovered = sql`COUNT(${revisions.id}) <= COUNT(${coveredRevisions.id})`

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
    findSessionCandidates: SqlSchema.findAll({
      Request: Schema.Struct({
        ...RoundScope.fields,
        categoryId: OralQuestionCategoryId,
        limit: QuestionCount,
      }),
      Result: sessionCandidate.Result,
      execute: ({ categoryId, limit, ...scope }) => sql`
        SELECT ${sessionCandidate.columns}
        ${availableQuestions(scope)}
          AND ${questions.categoryId} = ${categoryId}
        ORDER BY ${coveredRevisions.id} IS NOT NULL, ${questions.categoryPosition}, ${questions.id}
        LIMIT ${limit}
      `,
    }),
    storeCoverage: SqlSchema.void({
      Request: Schema.Struct({
        userId: UserId,
        qualificationPathId: QualificationPathId,
        questionId: OralQuestionId,
        oralRevisionId: OralRevisionId,
        roundNumber: LearningRoundNumber,
      }),
      execute: values => sql`
        INSERT INTO ${oralQuestionCoverage} ${sql.insert(values)}
        ON CONFLICT (${Table.names(
          oralQuestionCoverage.userId,
          oralQuestionCoverage.qualificationPathId,
          oralQuestionCoverage.questionId,
        )}) DO UPDATE
        SET ${Table.assignExcluded(
          oralQuestionCoverage.oralRevisionId,
          oralQuestionCoverage.roundNumber,
        )},
          ${Table.names(oralQuestionCoverage.coveredAt)} = clock_timestamp()
      `,
    }),
    storeLearningRound: SqlSchema.void({
      Request: oralLearningRounds.insertSchema('userId', 'qualificationPathId', 'roundNumber'),
      execute: values => sql`
        INSERT INTO ${oralLearningRounds} ${sql.insert(values)}
        ON CONFLICT (${Table.names(
          oralLearningRounds.userId,
          oralLearningRounds.qualificationPathId,
        )}) DO UPDATE
        SET ${Table.assignExcluded(oralLearningRounds.roundNumber)}
      `,
    }),
    deletePathCoverage: SqlSchema.void({
      Request: PathLearner,
      execute: ({ userId, pathId }) => sql`
        DELETE FROM ${oralQuestionCoverage}
        WHERE ${oralQuestionCoverage.userId} = ${userId}
          AND ${oralQuestionCoverage.qualificationPathId} = ${pathId}
      `,
    }),
    deletePathLearningRounds: SqlSchema.void({
      Request: PathLearner,
      execute: ({ userId, pathId }) => sql`
        DELETE FROM ${oralLearningRounds}
        WHERE ${oralLearningRounds.userId} = ${userId}
          AND ${oralLearningRounds.qualificationPathId} = ${pathId}
      `,
    }),
  }
}
