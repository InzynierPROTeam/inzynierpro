import { Uuid } from '@inzpro/domain/common/id'
import { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  Assessment,
  WorkItemId,
  WorkKind,
  WorkPriority,
  WorkTargetType,
  WorkSourceType,
  workSourceValues,
  WorkStatus,
} from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { advisoryLockKey } from '~backend/database/AdvisoryLock.js'
import * as Table from '~backend/database/Table.js'
import {
  workAssessments,
  workEvents,
  workItems,
  workSources,
  workTargets,
} from '~backend/database/tables/editorial-work.js'
import { editorialRevisions } from '~backend/database/tables/learning-content.js'
import { documentEditions, eliBuilds } from '~backend/database/tables/sources.js'
import { recalledQuestions } from '~backend/database/tables/submissions.js'

const originals = workTargets.as('original')

const others = workTargets.as('other')

const successors = workItems.as('w')

const insertedItem = Table.select(workItems.pick('id'))

const insertedTarget = Table.select(workTargets.pick('targetId'))

const assessedSource = Table.select(workAssessments.pick('sourceId'))

const lockedItem = Table.select(workItems.pick('id', 'kind', 'status', 'resolvingRevisionId'))

const targetType = Table.select(workTargets.pick('type'))

const SourceMatch = Schema.Struct({
  itemId: WorkItemId,
  sourceId: Uuid,
  type: workSources.submissionType,
})

const unreviewedBuild = Table.select({
  buildId: eliBuilds.id,
  editionId: documentEditions.id,
  published: Table.expression(Schema.Boolean)`${documentEditions.publishedAt} IS NOT NULL`,
})

export const makeWorkStatements = (sql: SqlClient.SqlClient) => ({
  lockUnreviewedBuild: SqlSchema.findOneOption({
    Request: WorkSourceType,
    Result: unreviewedBuild.Result,
    execute: type => sql`
      SELECT ${unreviewedBuild.columns}
      FROM ${eliBuilds}
      JOIN ${documentEditions} ON ${documentEditions.id} = ${eliBuilds.editionId}
      WHERE NOT EXISTS (
        SELECT 1
        FROM ${workSources}
        WHERE ${workSources.type} = ${type}
          AND ${workSources.sourceId} = ${eliBuilds.id}
      )
      ORDER BY ${eliBuilds.id}
      LIMIT 1
      FOR UPDATE OF ${documentEditions}
    `,
  }),
  findBuildReview: SqlSchema.findOneOption({
    Request: Schema.Struct({ type: WorkSourceType, buildId: workSources.buildIdSchema }),
    Result: Schema.Struct({}),
    execute: ({ type, buildId }) => sql`
      SELECT 1
      FROM ${workSources}
      WHERE ${workSources.type} = ${type}
        AND ${workSources.sourceId} = ${buildId}
      LIMIT 1
    `,
  }),
  addReview: SqlSchema.findOne({
    Request: workItems.insertSchema('kind', 'priority', 'status'),
    Result: insertedItem.Result,
    execute: values => sql`
      INSERT INTO ${workItems} ${sql.insert(values)}
      RETURNING ${insertedItem.columns}
    `,
  }),
  lockEditionReviews: SqlSchema.findAll({
    Request: Schema.Struct({
      editionId: workTargets.editionIdSchema,
      kind: WorkKind,
      type: WorkTargetType,
      statuses: Schema.Array(WorkStatus),
    }),
    Result: insertedItem.Result,
    execute: ({ editionId, kind, type, statuses }) => sql`
      SELECT ${insertedItem.columns}
      FROM ${workItems}
      JOIN ${workTargets} ON ${workTargets.itemId} = ${workItems.id}
      WHERE ${workTargets.targetId} = ${editionId}
        AND ${workTargets.type} = ${type}
        AND ${workItems.kind} = ${kind}
        AND ${workItems.status} IN ${sql.in(statuses)}
      ORDER BY ${workItems.id}
      FOR UPDATE OF ${workItems}
    `,
  }),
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
      SELECT pg_advisory_xact_lock(
        hashtextextended(${advisoryLockKey('work-target')} || ${workTargets.targetId}::text, 0)
      )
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
    Result: workSources.submissionReference,
    execute: itemId => sql`
      SELECT ${workSources.type}, ${workSources.sourceId} AS id
      FROM ${workSources}
      WHERE ${workSources.itemId} = ${itemId}
        AND ${workSources.type} IN ${sql.in(workSourceValues)}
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
