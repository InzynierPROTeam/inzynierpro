import {
  OralQuestionCategoryId,
  PathOralCategoryPosition,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  oralQuestionCategories,
  oralQuestions,
  pathOralCategories,
  pathOralQuestions,
} from '~backend/database/tables/learning-content.js'
import * as Table from '~backend/runtime/database/Table.js'

const createdCategory = Table.select(oralQuestionCategories.pick('id'))

const assignedPath = Table.select(pathOralCategories.pick('qualificationPathId'))

const assignedCategory = Table.select(pathOralCategories.pick('categoryId'))

const found = Schema.Struct({})

const PathCategory = Schema.Struct({
  pathId: QualificationPathId,
  categoryId: OralQuestionCategoryId,
})

export const makeOralCategoryWriteStatements = (sql: SqlClient.SqlClient) => {
  const assignment = (pathId: string, categoryId: string) =>
    sql`${pathOralCategories.qualificationPathId} = ${pathId} AND ${pathOralCategories.categoryId} = ${categoryId}`

  return {
    insert: SqlSchema.findOne({
      Request: Schema.Struct({ name: Schema.String, description: Schema.NullOr(Schema.String) }),
      Result: createdCategory.Result,
      execute: ({ name, description }) => sql`
        INSERT INTO ${oralQuestionCategories} (${Table.names(
          oralQuestionCategories.name,
          oralQuestionCategories.description,
        )})
        VALUES (${name}, ${description})
        RETURNING ${createdCategory.columns}
      `,
    }),
    lockCategory: SqlSchema.findAll({
      Request: OralQuestionCategoryId,
      Result: found,
      execute: id => sql`
        SELECT 1 FROM ${oralQuestionCategories}
        WHERE ${oralQuestionCategories.id} = ${id}
        FOR UPDATE
      `,
    }),
    lockPathAssignments: SqlSchema.void({
      Request: QualificationPathId,
      execute: id =>
        sql`SELECT pg_advisory_xact_lock(hashtextextended(${`oral-categories:${id}`}, 0))`,
    }),
    update: SqlSchema.void({
      Request: Schema.Struct({
        id: OralQuestionCategoryId,
        name: Schema.String,
        description: Schema.NullOr(Schema.String),
      }),
      execute: ({ id, name, description }) => sql`
        UPDATE ${oralQuestionCategories}
        SET ${Table.names(oralQuestionCategories.name)} = ${name},
          ${Table.names(oralQuestionCategories.description)} = ${description}
        WHERE ${oralQuestionCategories.id} = ${id}
      `,
    }),
    findUse: SqlSchema.findAll({
      Request: OralQuestionCategoryId,
      Result: found,
      execute: id => sql`
        SELECT 1 FROM ${oralQuestions}
        WHERE ${oralQuestions.categoryId} = ${id}
        LIMIT 1
      `,
    }),
    deleteCategoryAssignments: SqlSchema.void({
      Request: OralQuestionCategoryId,
      execute: id =>
        sql`DELETE FROM ${pathOralCategories} WHERE ${pathOralCategories.categoryId} = ${id}`,
    }),
    deleteCategory: SqlSchema.void({
      Request: OralQuestionCategoryId,
      execute: id =>
        sql`DELETE FROM ${oralQuestionCategories} WHERE ${oralQuestionCategories.id} = ${id}`,
    }),
    findPathIds: SqlSchema.findAll({
      Request: OralQuestionCategoryId,
      Result: assignedPath.Result,
      execute: id => sql`
        SELECT ${assignedPath.columns}
        FROM ${pathOralCategories}
        WHERE ${pathOralCategories.categoryId} = ${id}
        ORDER BY ${pathOralCategories.qualificationPathId}
      `,
    }),
    insertAssignment: SqlSchema.void({
      Request: PathCategory,
      execute: ({ pathId, categoryId }) => sql`
        INSERT INTO ${pathOralCategories} (${Table.names(
          pathOralCategories.qualificationPathId,
          pathOralCategories.categoryId,
          pathOralCategories.position,
        )})
        SELECT ${pathId}, ${categoryId}, COALESCE(MAX(${pathOralCategories.position}), 0) + 1
        FROM ${pathOralCategories}
        WHERE ${pathOralCategories.qualificationPathId} = ${pathId}
        ON CONFLICT (${Table.names(
          pathOralCategories.qualificationPathId,
          pathOralCategories.categoryId,
        )}) DO NOTHING
      `,
    }),
    deleteQuestionAssignments: SqlSchema.void({
      Request: PathCategory,
      execute: ({ pathId, categoryId }) => sql`
        DELETE FROM ${pathOralQuestions}
        WHERE ${pathOralQuestions.qualificationPathId} = ${pathId}
          AND ${pathOralQuestions.categoryId} = ${categoryId}
      `,
    }),
    deleteAssignment: SqlSchema.void({
      Request: PathCategory,
      execute: ({ pathId, categoryId }) =>
        sql`DELETE FROM ${pathOralCategories} WHERE ${assignment(pathId, categoryId)}`,
    }),
    findPathCategoryIds: SqlSchema.findAll({
      Request: QualificationPathId,
      Result: assignedCategory.Result,
      execute: id => sql`
        SELECT ${assignedCategory.columns}
        FROM ${pathOralCategories}
        WHERE ${pathOralCategories.qualificationPathId} = ${id}
        ORDER BY ${pathOralCategories.position}
      `,
    }),
    updatePosition: SqlSchema.void({
      Request: Schema.Struct({ ...PathCategory.fields, position: PathOralCategoryPosition }),
      execute: ({ pathId, categoryId, position }) => sql`
        UPDATE ${pathOralCategories}
        SET ${Table.names(pathOralCategories.position)} = ${position}
        WHERE ${assignment(pathId, categoryId)}
      `,
    }),
  }
}
