import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  OralCategoryPosition,
  OralQuestionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { PathOralCategoryPosition } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { PathScopeVersionId } from '@inzpro/domain/modules/learning-content/path-scope'
import { PathDocumentPosition } from '@inzpro/domain/modules/learning-content/reference-document'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  MaterialUpdateId,
  newQuestion,
  QuestionChange,
  withdrawnQuestion,
} from '@inzpro/domain/modules/material-updates/material-update'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  oralQuestionCategories,
  oralQuestions,
  oralRevisions,
  pathOralCategories,
  pathOralQuestions,
  pathQuestions,
  questionRevisions,
  writtenQuestions,
} from '~backend/database/tables/learning-content.js'
import {
  materialUpdateOralQuestions,
  materialUpdateWrittenQuestions,
  materialUpdates,
} from '~backend/database/tables/material-updates.js'
import {
  referenceDocuments,
  pathScopeDocuments,
  pathScopeVersions,
} from '~backend/database/tables/sources.js'
import { cursorQuery } from '~backend/runtime/database/CursorPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

import { QuestionEventKind, revisionWithdrawal } from '../../domain/MaterialUpdate.js'

const scopeDocuments = pathScopeDocuments.as('scope')

const writtenPathQuestions = pathQuestions.as('pq')

const written = writtenQuestions.as('q')

const writtenRevisions = questionRevisions.as('r')

const writtenChanges = materialUpdateWrittenQuestions.as('c')

const listedDocumentPosition = Table.expression(PathDocumentPosition)`
  COALESCE(${scopeDocuments.position}, 2147483647)
`

const documents = referenceDocuments.as('d')

const oralPathQuestions = pathOralQuestions.as('opq')

const oral = oralQuestions.as('oq')

const oralQuestionRevisions = oralRevisions.as('orv')

const oralChanges = materialUpdateOralQuestions.as('oc')

const categoryPlacements = pathOralCategories.as('pc')

const categories = oralQuestionCategories.as('cat')

const laterVersions = pathScopeVersions.as('later')

const earlierVersions = pathScopeVersions.as('earlier')

const addedDocuments = pathScopeDocuments.as('added')

const droppedDocuments = pathScopeDocuments.as('dropped')

const scopeChange = Schema.Struct({
  versionId: PathScopeVersionId,
  questionId: WrittenQuestionId,
  change: QuestionChange,
})

const writtenPublication = Table.select({
  ...writtenRevisions.pick('questionId'),
  kind: Table.expression(QuestionEventKind)`${writtenRevisions.changeKind}`,
  at: Table.expression(DateTimeUtc)`${writtenRevisions.publishedAt}`,
})

const oralPublication = Table.select({
  ...oralQuestionRevisions.pick('questionId'),
  kind: Table.expression(QuestionEventKind)`${oralQuestionRevisions.changeKind}`,
  at: Table.expression(DateTimeUtc)`${oralQuestionRevisions.publishedAt}`,
})

const presentUpdate = Table.select({})

const changedWrittenQuestion = Table.select({
  questionId: written.id,
  ...writtenChanges.pick('change'),
  changedAt: Table.expression(
    DateTimeUtc,
  )`COALESCE(${writtenRevisions.withdrawnAt}, ${writtenRevisions.publishedAt})`,
  isWithdrawn: Table.expression(Schema.Boolean)`${writtenRevisions.withdrawnAt} IS NOT NULL`,
  ...writtenRevisions.pick('body'),
  documentCode: documents.code,
  documentTitle: documents.title,
  documentPosition: listedDocumentPosition,
})

const changedOralQuestion = Table.select({
  questionId: oral.id,
  ...oralChanges.pick('change'),
  changedAt: Table.expression(
    DateTimeUtc,
  )`COALESCE(${oralQuestionRevisions.withdrawnAt}, ${oralQuestionRevisions.publishedAt})`,
  isWithdrawn: Table.expression(Schema.Boolean)`${oralQuestionRevisions.withdrawnAt} IS NOT NULL`,
  ...oralQuestionRevisions.pick('body'),
  categoryId: categories.id,
  categoryName: categories.name,
  categoryPosition: categoryPlacements.position,
  questionPosition: oral.categoryPosition,
})

const EventWindow = Schema.Struct({
  pathId: QualificationPathId,
  from: DateTimeUtc,
  until: DateTimeUtc,
})

const PathUpdate = Schema.Struct({
  pathId: QualificationPathId,
  materialUpdateId: MaterialUpdateId,
})

export const makeMaterialUpdateReadStatements = (sql: SqlClient.SqlClient) => ({
  paginateWrittenQuestions: cursorQuery(sql, {
    Request: PathUpdate,
    Result: changedWrittenQuestion.Result,
    key: Schema.Struct({ documentPosition: PathDocumentPosition, questionId: WrittenQuestionId }),
    order: [
      ['documentPosition', listedDocumentPosition, 'asc'],
      ['questionId', written.id, 'asc'],
    ],
    rows: ({ pathId, materialUpdateId }, window) => sql`
      SELECT ${changedWrittenQuestion.columns}
      FROM ${writtenChanges}
      JOIN ${written} ON ${written.id} = ${writtenChanges.questionId}
      JOIN ${writtenRevisions} ON ${writtenRevisions.id} = ${written.currentRevisionId}
      JOIN ${writtenPathQuestions} ON ${writtenPathQuestions.questionId} = ${written.id}
        AND ${writtenPathQuestions.qualificationPathId} = ${pathId}
      LEFT JOIN current_scope_documents(${pathId}) AS scope
        ON ${scopeDocuments.documentId} = ${writtenPathQuestions.documentId}
      JOIN ${documents} ON ${documents.id} = ${writtenPathQuestions.documentId}
      WHERE ${writtenChanges.materialUpdateId} = ${materialUpdateId}
        AND ${window.after}
      ORDER BY ${window.orderBy}
      LIMIT ${window.limit}
    `,
  }),
  paginateOralQuestions: cursorQuery(sql, {
    Request: PathUpdate,
    Result: changedOralQuestion.Result,
    key: Schema.Struct({
      categoryPosition: PathOralCategoryPosition,
      questionPosition: OralCategoryPosition,
      questionId: OralQuestionId,
    }),
    order: [
      ['categoryPosition', categoryPlacements.position, 'asc'],
      ['questionPosition', oral.categoryPosition, 'asc'],
      ['questionId', oral.id, 'asc'],
    ],
    rows: ({ pathId, materialUpdateId }, window) => sql`
      SELECT ${changedOralQuestion.columns}
      FROM ${oralChanges}
      JOIN ${oral} ON ${oral.id} = ${oralChanges.questionId}
      JOIN ${oralQuestionRevisions} ON ${oralQuestionRevisions.id} = ${oral.currentRevisionId}
      JOIN ${oralPathQuestions} ON ${oralPathQuestions.questionId} = ${oral.id}
        AND ${oralPathQuestions.qualificationPathId} = ${pathId}
      JOIN ${categoryPlacements} ON ${categoryPlacements.qualificationPathId} = ${oralPathQuestions.qualificationPathId}
        AND ${categoryPlacements.categoryId} = ${oralPathQuestions.categoryId}
      JOIN ${categories} ON ${categories.id} = ${oralPathQuestions.categoryId}
      WHERE ${oralChanges.materialUpdateId} = ${materialUpdateId}
        AND ${window.after}
      ORDER BY ${window.orderBy}
      LIMIT ${window.limit}
    `,
  }),
  findWrittenEvents: SqlSchema.findAll({
    Request: EventWindow,
    Result: writtenPublication.Result,
    execute: ({ pathId, from, until }) => sql`
      SELECT ${writtenPublication.columns}
      FROM ${writtenPathQuestions}
      JOIN ${writtenRevisions} ON ${writtenRevisions.questionId} = ${writtenPathQuestions.questionId}
      WHERE ${writtenPathQuestions.qualificationPathId} = ${pathId}
        AND ${writtenRevisions.publishedAt} > ${from}
        AND ${writtenRevisions.publishedAt} <= ${until}
      UNION ALL
      SELECT ${writtenRevisions.questionId}, ${revisionWithdrawal}, ${writtenRevisions.withdrawnAt}
      FROM ${writtenPathQuestions}
      JOIN ${written} ON ${written.id} = ${writtenPathQuestions.questionId}
      JOIN ${writtenRevisions} ON ${writtenRevisions.id} = ${written.currentRevisionId}
      WHERE ${writtenPathQuestions.qualificationPathId} = ${pathId}
        AND ${writtenRevisions.withdrawnAt} > ${from}
        AND ${writtenRevisions.withdrawnAt} <= ${until}
    `,
  }),
  findOralEvents: SqlSchema.findAll({
    Request: EventWindow,
    Result: oralPublication.Result,
    execute: ({ pathId, from, until }) => sql`
      SELECT ${oralPublication.columns}
      FROM ${oralPathQuestions}
      JOIN ${oralQuestionRevisions} ON ${oralQuestionRevisions.questionId} = ${oralPathQuestions.questionId}
      WHERE ${oralPathQuestions.qualificationPathId} = ${pathId}
        AND ${oralQuestionRevisions.publishedAt} > ${from}
        AND ${oralQuestionRevisions.publishedAt} <= ${until}
      UNION ALL
      SELECT ${oralQuestionRevisions.questionId}, ${revisionWithdrawal}, ${oralQuestionRevisions.withdrawnAt}
      FROM ${oralPathQuestions}
      JOIN ${oral} ON ${oral.id} = ${oralPathQuestions.questionId}
      JOIN ${oralQuestionRevisions} ON ${oralQuestionRevisions.id} = ${oral.currentRevisionId}
      WHERE ${oralPathQuestions.qualificationPathId} = ${pathId}
        AND ${oralQuestionRevisions.withdrawnAt} > ${from}
        AND ${oralQuestionRevisions.withdrawnAt} <= ${until}
    `,
  }),
  findScopeChanges: SqlSchema.findAll({
    Request: EventWindow,
    Result: scopeChange,
    execute: ({ pathId, from, until }) => sql`
      WITH versions AS (
        SELECT ${laterVersions.id}, ${earlierVersions.id} AS previous_id
        FROM ${laterVersions}
        JOIN ${earlierVersions} ON ${earlierVersions.qualificationPathId} = ${laterVersions.qualificationPathId}
          AND ${earlierVersions.version} = ${laterVersions.version} - 1
        WHERE ${laterVersions.qualificationPathId} = ${pathId}
          AND ${laterVersions.createdAt} > ${from}
          AND ${laterVersions.createdAt} <= ${until}
      ),
      changed AS (
        SELECT versions.id AS version_id, ${addedDocuments.documentId}, ${newQuestion} AS change
        FROM versions
        JOIN ${addedDocuments} ON ${addedDocuments.scopeVersionId} = versions.id
        WHERE NOT EXISTS (
          SELECT 1
          FROM ${droppedDocuments}
          WHERE ${droppedDocuments.scopeVersionId} = versions.previous_id
            AND ${droppedDocuments.documentId} = ${addedDocuments.documentId}
        )
        UNION ALL
        SELECT versions.id, ${droppedDocuments.documentId}, ${withdrawnQuestion}
        FROM versions
        JOIN ${droppedDocuments} ON ${droppedDocuments.scopeVersionId} = versions.previous_id
        WHERE NOT EXISTS (
          SELECT 1
          FROM ${addedDocuments}
          WHERE ${addedDocuments.scopeVersionId} = versions.id
            AND ${addedDocuments.documentId} = ${droppedDocuments.documentId}
        )
      )
      SELECT changed.version_id, ${writtenPathQuestions.questionId}, changed.change
      FROM changed
      JOIN ${writtenPathQuestions} ON ${writtenPathQuestions.documentId} = changed.document_id
        AND ${writtenPathQuestions.qualificationPathId} = ${pathId}
      JOIN ${written} ON ${written.id} = ${writtenPathQuestions.questionId}
      JOIN ${writtenRevisions} ON ${writtenRevisions.id} = ${written.currentRevisionId}
      WHERE ${writtenRevisions.publishedAt} IS NOT NULL
        AND ${writtenRevisions.withdrawnAt} IS NULL
      ORDER BY changed.version_id, ${writtenPathQuestions.questionId}
    `,
  }),
  findStudying: SqlSchema.findAll({
    Request: Schema.Struct({
      pathId: QualificationPathId,
      versionId: PathScopeVersionId,
      userIds: Schema.NonEmptyArray(UserId),
    }),
    Result: Schema.Struct({ userId: UserId }),
    execute: ({ pathId, versionId, userIds }) => sql`
      SELECT learner.user_id
      FROM UNNEST(${userIds}::uuid[]) AS learner(user_id)
      WHERE path_scope_version(${pathId}, learner_exam_session(learner.user_id, ${pathId})) = ${versionId}
    `,
  }),
  findPathUpdate: SqlSchema.findOneOption({
    Request: PathUpdate,
    Result: presentUpdate.Result,
    execute: ({ pathId, materialUpdateId }) => sql`
      SELECT 1
      FROM ${materialUpdates}
      WHERE ${materialUpdates.id} = ${materialUpdateId}
        AND ${materialUpdates.qualificationPathId} = ${pathId}
      LIMIT 1
    `,
  }),
})
