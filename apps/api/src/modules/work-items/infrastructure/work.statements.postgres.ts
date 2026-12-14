import { Uuid } from '@inzpro/domain/common/id'
import { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import {
  Assessment,
  WorkItemId,
  WorkKind,
  WorkPriority,
  WorkSource,
  WorkStatus,
} from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~api/database/table.js'
import { editorialRevisions } from '~api/database/tables/learning-content.js'
import { recalledQuestions } from '~api/database/tables/submissions.js'
import {
  workAssessments,
  workEvents,
  workItems,
  workSources,
  workTargets,
} from '~api/database/tables/work-items.js'

const originals = workTargets.as('original')

const others = workTargets.as('other')

const successors = workItems.as('w')

const insertedItem = Table.select(workItems.pick('id'))

const insertedTarget = Table.select(workTargets.pick('targetId'))

const assessedSource = Table.select(workAssessments.pick('sourceId'))

const lockedItem = Table.select(workItems.pick('id', 'kind', 'status'))

const targetType = Table.select(workTargets.pick('type'))

const AttachedSource = Schema.Union([
  Schema.Struct({ type: Schema.Literal('question_report'), id: QuestionReportId }),
  Schema.Struct({ type: Schema.Literal('app_report'), id: AppReportId }),
  Schema.Struct({ type: Schema.Literal('recalled_question_set'), id: RecalledQuestionSetId }),
])

const SourceMatch = Schema.Struct({ itemId: WorkItemId, sourceId: Uuid, type: WorkSource })

export const makeWorkStatements = (sql: SqlClient.SqlClient) => ({
  addTask: SqlSchema.findOne({
    Request: Schema.Struct({
      kind: WorkKind,
      title: Schema.String,
      description: Schema.String,
      priority: WorkPriority,
    }),
    Result: insertedItem.Result,
    execute: ({ kind, title, description, priority }) => sql`
      INSERT INTO ${workItems} (${Table.names(workItems.kind, workItems.title, workItems.description, workItems.priority)})
      VALUES (${kind}, ${title}, ${description}, ${priority})
      RETURNING ${insertedItem.columns}
    `,
  }),
  addCurrentTarget: SqlSchema.findAll({
    Request: Schema.Struct({
      itemId: WorkItemId,
      type: QuestionContentRevisionKind,
      targetId: Uuid,
    }),
    Result: insertedTarget.Result,
    execute: ({ itemId, type, targetId }) => sql`
      INSERT INTO ${workTargets} (${Table.names(workTargets.itemId, workTargets.type, workTargets.targetId)})
      SELECT ${itemId}, ${editorialRevisions.type}, ${editorialRevisions.questionId}
      FROM ${editorialRevisions}
      WHERE ${editorialRevisions.questionId} = ${targetId}
        AND ${editorialRevisions.type} = ${type}
        AND ${editorialRevisions.current}
      ON CONFLICT DO NOTHING
      RETURNING ${insertedTarget.columns}
    `,
  }),
  moveSource: SqlSchema.void({
    Request: Schema.Struct({ ...SourceMatch.fields, targetItemId: WorkItemId }),
    execute: ({ itemId, targetItemId, sourceId, type }) => sql`
      UPDATE ${workSources}
      SET ${Table.names(workSources.itemId)} = ${targetItemId}
      WHERE ${workSources.itemId} = ${itemId}
        AND ${workSources.sourceId} = ${sourceId}
        AND ${workSources.type} = ${type}
    `,
  }),
  copyTargets: SqlSchema.void({
    Request: Schema.Struct({ from: WorkItemId, to: WorkItemId }),
    execute: ({ from, to }) => sql`
      INSERT INTO ${workTargets} (${Table.names(workTargets.itemId, workTargets.type, workTargets.targetId)})
      SELECT ${to}, ${workTargets.type}, ${workTargets.targetId}
      FROM ${workTargets}
      WHERE ${workTargets.itemId} = ${from}
      ON CONFLICT DO NOTHING
    `,
  }),
  markMerged: SqlSchema.void({
    Request: Schema.Struct({ from: WorkItemId, to: WorkItemId, status: WorkStatus }),
    execute: ({ from, to, status }) => sql`
      UPDATE ${workItems}
      SET ${Table.names(workItems.status)} = ${status}, ${Table.names(workItems.mergedInto)} = ${to}
      WHERE ${workItems.id} = ${from}
    `,
  }),
  deleteSource: SqlSchema.void({
    Request: SourceMatch,
    execute: ({ itemId, sourceId, type }) => sql`
      DELETE FROM ${workSources}
      WHERE ${workSources.itemId} = ${itemId}
        AND ${workSources.sourceId} = ${sourceId}
        AND ${workSources.type} = ${type}
    `,
  }),
  assessRecalledQuestion: SqlSchema.findAll({
    Request: Schema.Struct({
      sourceId: Uuid,
      position: Schema.Int,
      assessment: Assessment,
      questionId: Schema.OptionFromNullOr(Uuid),
    }),
    Result: assessedSource.Result,
    execute: ({ sourceId, position, assessment, questionId }) => sql`
      INSERT INTO ${workAssessments} (${Table.names(workAssessments.sourceId, workAssessments.position, workAssessments.assessment, workAssessments.questionId)})
      SELECT ${recalledQuestions.recalledQuestionSetId}, ${recalledQuestions.position}, ${assessment}, ${questionId}
      FROM ${recalledQuestions}
      WHERE ${recalledQuestions.recalledQuestionSetId} = ${sourceId}
        AND ${recalledQuestions.position} = ${position}
        AND (
          ${questionId}::uuid IS NULL
          OR EXISTS (
            SELECT 1
            FROM ${editorialRevisions}
            WHERE ${editorialRevisions.questionId} = ${questionId}
              AND ${editorialRevisions.current}
          )
        )
      ON CONFLICT (${Table.names(workAssessments.sourceId, workAssessments.position)})
      DO UPDATE SET ${Table.assignExcluded(workAssessments.assessment, workAssessments.questionId)}
      RETURNING ${assessedSource.columns}
    `,
  }),
  lockTargetIdentities: SqlSchema.void({
    Request: WorkItemId,
    execute: itemId => sql`
      SELECT pg_advisory_xact_lock(hashtextextended(${workTargets.targetId}::text, 0))
      FROM ${workTargets}
      WHERE ${workTargets.itemId} = ${itemId}
      ORDER BY ${workTargets.targetId}
    `,
  }),
  findActiveSuccessor: SqlSchema.findOneOption({
    Request: WorkItemId,
    Result: Schema.Struct({}),
    execute: itemId => sql`
      SELECT 1
      FROM ${originals}
      JOIN ${others} USING (${Table.names(workTargets.type, workTargets.targetId)})
      JOIN ${successors} ON ${successors.id} = ${others.itemId}
      WHERE ${originals.itemId} = ${itemId}
        AND ${others.itemId} <> ${itemId}
        AND ${successors.kind} = 'question_issue'
        AND ${successors.status} IN ('open', 'in_progress')
      LIMIT 1
    `,
  }),
  lockItem: SqlSchema.findOneOption({
    Request: WorkItemId,
    Result: lockedItem.Result,
    execute: id => sql`
      SELECT ${lockedItem.columns}
      FROM ${workItems}
      WHERE ${workItems.id} = ${id}
      LIMIT 1
      FOR UPDATE
    `,
  }),
  findSources: SqlSchema.findAll({
    Request: WorkItemId,
    Result: AttachedSource,
    execute: itemId => sql`
      SELECT ${workSources.type}, ${workSources.sourceId} AS id
      FROM ${workSources}
      WHERE ${workSources.itemId} = ${itemId}
      ORDER BY ${workSources.sourceId}
    `,
  }),
  findTargetTypes: SqlSchema.findAll({
    Request: WorkItemId,
    Result: targetType.Result,
    execute: itemId => sql`
      SELECT DISTINCT ${targetType.columns}
      FROM ${workTargets}
      WHERE ${workTargets.itemId} = ${itemId}
    `,
  }),
  touchItem: SqlSchema.void({
    Request: WorkItemId,
    execute: id => sql`
      UPDATE ${workItems}
      SET ${Table.names(workItems.updatedAt)} = now()
      WHERE ${workItems.id} = ${id}
    `,
  }),
  addEvent: SqlSchema.void({
    Request: workEvents.insertSchema(
      'itemId',
      'actorId',
      'kind',
      'value',
      'sourceId',
      'relatedId',
      'position',
      'assigneeId',
    ),
    execute: values => sql`
      INSERT INTO ${workEvents} ${sql.insert(values)}
    `,
  }),
  changeAssignee: SqlSchema.void({
    Request: Schema.Struct({ id: WorkItemId, ...workItems.updateSchema('assigneeId').fields }),
    execute: ({ id, ...changes }) => sql`
      UPDATE ${workItems}
      SET ${sql.update(changes)}
      WHERE ${workItems.id} = ${id}
    `,
  }),
  changePriority: SqlSchema.void({
    Request: Schema.Struct({ id: WorkItemId, ...workItems.updateSchema('priority').fields }),
    execute: ({ id, ...changes }) => sql`
      UPDATE ${workItems}
      SET ${sql.update(changes)}
      WHERE ${workItems.id} = ${id}
    `,
  }),
  changeStatus: SqlSchema.void({
    Request: Schema.Struct({ id: WorkItemId, ...workItems.updateSchema('status').fields }),
    execute: ({ id, ...changes }) => sql`
      UPDATE ${workItems}
      SET ${sql.update(changes)}
      WHERE ${workItems.id} = ${id}
    `,
  }),
})
