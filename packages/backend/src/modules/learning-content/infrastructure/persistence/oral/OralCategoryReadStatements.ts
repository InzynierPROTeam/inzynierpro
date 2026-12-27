import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  oralQuestionCategories,
  oralQuestions,
  pathOralCategories,
} from '~backend/database/tables/learning-content.js'
import * as Table from '~backend/runtime/database/Table.js'

const categories = oralQuestionCategories.as('c')

const questions = oralQuestions.as('q')

const pathCategories = pathOralCategories.as('pc')

const category = Table.select({
  ...categories.pick('id', 'name', 'description'),
  questionCount: Table.expression(QuestionCount)`
    (SELECT count(*)::int FROM ${questions} WHERE ${questions.categoryId} = ${categories.id})`,
})

const assignment = Table.select(
  pathCategories.pick('categoryId', 'qualificationPathId', 'position'),
)

export const makeOralCategoryReadStatements = (sql: SqlClient.SqlClient) => ({
  findCategories: SqlSchema.findAll({
    Request: Schema.Void,
    Result: category.Result,
    execute: () => sql`
      SELECT ${category.columns}
      FROM ${categories}
      ORDER BY ${categories.name}, ${categories.id}
    `,
  }),
  findAssignments: SqlSchema.findAll({
    Request: Schema.Void,
    Result: assignment.Result,
    execute: () => sql`
      SELECT ${assignment.columns}
      FROM ${pathCategories}
      ORDER BY ${pathCategories.qualificationPathId}, ${pathCategories.position}
    `,
  }),
})
