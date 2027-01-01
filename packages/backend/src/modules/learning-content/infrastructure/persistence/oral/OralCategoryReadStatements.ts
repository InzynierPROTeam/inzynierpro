import {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  oralQuestionCategories,
  oralQuestions,
  oralSubcategories,
  pathOralCategories,
} from '~backend/database/tables/learning-content.js'
import { referenceDocuments, pathScopeDocuments } from '~backend/database/tables/sources.js'
import * as Table from '~backend/runtime/database/Table.js'

const categories = oralQuestionCategories.as('c')

const questions = oralQuestions.as('q')

const pathCategories = pathOralCategories.as('pc')

const category = Table.select({
  ...categories.pick('id', 'name', 'description', 'kind', 'documentId'),
  documentTitle: Table.nullable(referenceDocuments.title),
  questionCount: Table.expression(QuestionCount)`
    (SELECT count(*)::int FROM ${questions} WHERE ${questions.categoryId} = ${categories.id})`,
})

const assignment = Table.select(
  pathCategories.pick('categoryId', 'qualificationPathId', 'position'),
)

const child = Table.select({
  ...oralSubcategories.pick('id', 'categoryId', 'name'),
  questionCount: Table.expression(QuestionCount)`
 (SELECT count(*)::int FROM ${questions} WHERE ${questions.subcategoryId} = ${oralSubcategories.id})`,
})

export const makeOralCategoryReadStatements = (sql: SqlClient.SqlClient) => ({
  findScope: SqlSchema.findAll({
    Request: ReferenceDocumentId,
    Result: Table.select(pathScopeDocuments.pick('qualificationPathId')).Result,
    execute: id => sql`SELECT ${pathScopeDocuments.qualificationPathId}
      FROM ${pathScopeDocuments}
      WHERE ${pathScopeDocuments.documentId} = ${id}
      AND ${pathScopeDocuments.scopeVersionId} = path_scope_version(${pathScopeDocuments.qualificationPathId}, NULL)
      ORDER BY ${pathScopeDocuments.qualificationPathId}`,
  }),
  findChildren: SqlSchema.findAll({
    Request: Schema.Void,
    Result: child.Result,
    execute: () => sql`
      SELECT ${child.columns}
      FROM ${oralSubcategories}
      ORDER BY ${oralSubcategories.categoryId}, ${oralSubcategories.position}`,
  }),
  findCategories: SqlSchema.findAll({
    Request: Schema.Void,
    Result: category.Result,
    execute: () => sql`
      SELECT ${category.columns}
      FROM ${categories}
      LEFT JOIN ${referenceDocuments} ON ${referenceDocuments.id} = ${categories.documentId}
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
