import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import {
  OralCategoryPosition,
  OralQuestionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { PathOralCategoryPosition } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { PathDocumentPosition } from '@inzpro/domain/modules/learning-content/reference-document'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { cursorQuery } from '~backend/database/CursorPagination.js'
import * as Table from '~backend/database/Table.js'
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
import { pathDocuments, referenceDocuments } from '~backend/database/tables/sources.js'
import {
  MaterialUpdateRunId,
  QuestionEventKind,
  revisionWithdrawal,
} from '~backend/modules/material-updates/domain/MaterialUpdateModel.js'

const previousUpdates = materialUpdates.as('pu')

const writtenPathQuestions = pathQuestions.as('pq')

const written = writtenQuestions.as('q')

const writtenRevisions = questionRevisions.as('r')

const writtenChanges = materialUpdateWrittenQuestions.as('c')

const placements = pathDocuments.as('pd')

const documents = referenceDocuments.as('d')

const oralPathQuestions = pathOralQuestions.as('opq')

const oral = oralQuestions.as('oq')

const oralQuestionRevisions = oralRevisions.as('orv')

const oralChanges = materialUpdateOralQuestions.as('oc')

const categoryPlacements = pathOralCategories.as('pc')

const categories = oralQuestionCategories.as('cat')

const startedUpdate = Table.select(materialUpdates.pick('id', 'changesFrom', 'changesUntil'))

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
  documentPosition: placements.position,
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

export const makeMaterialUpdateStatements = (sql: SqlClient.SqlClient) => ({
  paginateWrittenQuestions: cursorQuery(sql, {
    Request: PathUpdate,
    Result: changedWrittenQuestion.Result,
    key: Schema.Struct({ documentPosition: PathDocumentPosition, questionId: WrittenQuestionId }),
    order: [
      ['documentPosition', placements.position, 'asc'],
      ['questionId', written.id, 'asc'],
    ],
    rows: ({ pathId, materialUpdateId }, window) => sql`
      SELECT ${changedWrittenQuestion.columns}
      FROM ${writtenChanges}
      JOIN ${written} ON ${written.id} = ${writtenChanges.questionId}
      JOIN ${writtenRevisions} ON ${writtenRevisions.id} = ${written.currentRevisionId}
      JOIN ${writtenPathQuestions} ON ${writtenPathQuestions.questionId} = ${written.id}
        AND ${writtenPathQuestions.qualificationPathId} = ${pathId}
      JOIN ${placements} ON ${placements.qualificationPathId} = ${writtenPathQuestions.qualificationPathId}
        AND ${placements.documentId} = ${writtenPathQuestions.documentId}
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
      JOIN ${oralQuestionRevisions} ON ${oralQuestionRevisions.questionId} = ${oralPathQuestions.questionId}
      WHERE ${oralPathQuestions.qualificationPathId} = ${pathId}
        AND ${oralQuestionRevisions.withdrawnAt} > ${from}
        AND ${oralQuestionRevisions.withdrawnAt} <= ${until}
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
  start: SqlSchema.findOneOption({
    Request: Schema.Struct({
      pathId: QualificationPathId,
      runId: MaterialUpdateRunId,
      lookbackSeconds: Schema.Finite,
    }),
    Result: startedUpdate.Result,
    execute: ({ pathId, runId, lookbackSeconds }) => sql`
      INSERT INTO ${materialUpdates} (${Table.names(
        materialUpdates.qualificationPathId,
        materialUpdates.runId,
        materialUpdates.changesFrom,
        materialUpdates.changesUntil,
      )})
      SELECT ${pathId}, ${runId}, COALESCE(
        (
          SELECT MAX(${previousUpdates.changesUntil})
          FROM ${previousUpdates}
          WHERE ${previousUpdates.qualificationPathId} = ${pathId}
        ),
        CLOCK_TIMESTAMP() - MAKE_INTERVAL(secs => ${lookbackSeconds})
      ), CLOCK_TIMESTAMP()
      ON CONFLICT (${Table.names(materialUpdates.qualificationPathId, materialUpdates.runId)}) DO NOTHING
      RETURNING ${startedUpdate.columns}
    `,
  }),
  addWrittenQuestions: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      materialUpdateWrittenQuestions.insertSchema('materialUpdateId', 'questionId', 'change'),
    ),
    execute: rows => sql`INSERT INTO ${materialUpdateWrittenQuestions} ${sql.insert(rows)}`,
  }),
  addOralQuestions: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      materialUpdateOralQuestions.insertSchema('materialUpdateId', 'questionId', 'change'),
    ),
    execute: rows => sql`INSERT INTO ${materialUpdateOralQuestions} ${sql.insert(rows)}`,
  }),
})
