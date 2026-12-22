import { Uuid } from '@inzpro/domain/common/id'
import { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  RecalledQuestionSetId,
  RecalledQuestionPosition,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import { recalledQuestionSetSubmission } from '@inzpro/domain/modules/submissions/submission'
import {
  WorkItemId,
  workStatusOpen,
  workStatusInProgress,
  assessmentCandidate,
  workEventFix,
  workKindQuestionIssue,
  workKindReferenceCheck,
} from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import {
  workAssessments,
  workEvents,
  workItems,
  workSources,
  workTargets,
} from '~backend/database/tables/editorial-work.js'

const linkedItems = workItems.as('linked')
const resolvedItem = Table.select(workItems.pick('id'))

export const makeWorkDraftStatements = (sql: SqlClient.SqlClient) => ({
  lockCandidate: SqlSchema.findOneOption({
    Request: Schema.Struct({
      itemId: WorkItemId,
      sourceId: RecalledQuestionSetId,
      position: RecalledQuestionPosition,
    }),
    Result: Schema.Struct({}),
    execute: ({ itemId, sourceId, position }) => sql`
      SELECT 1
      FROM ${workItems}
      JOIN ${workSources} ON ${workSources.itemId} = ${workItems.id}
      JOIN ${workAssessments} ON ${workAssessments.sourceId} = ${workSources.sourceId}
      WHERE ${workItems.id} = ${itemId}
        AND ${workItems.status} IN (${workStatusOpen}, ${workStatusInProgress})
        AND ${workSources.type} = ${recalledQuestionSetSubmission}
        AND ${workSources.sourceId} = ${sourceId}
        AND ${workAssessments.position} = ${position}
        AND ${workAssessments.assessment} = ${assessmentCandidate}
      LIMIT 1
      FOR UPDATE
    `,
  }),
  lockIssueTarget: SqlSchema.findOneOption({
    Request: Schema.Struct({
      itemId: WorkItemId,
      type: QuestionContentRevisionKind,
      targetId: Uuid,
    }),
    Result: Schema.Struct({}),
    execute: ({ itemId, type, targetId }) => sql`
      SELECT 1
      FROM ${workItems}
      JOIN ${workTargets} ON ${workTargets.itemId} = ${workItems.id}
      WHERE ${workItems.id} = ${itemId}
        AND ${workItems.kind} IN (${workKindQuestionIssue}, ${workKindReferenceCheck})
        AND ${workItems.status} IN (${workStatusOpen}, ${workStatusInProgress})
        AND ${workTargets.type} = ${type}
        AND ${workTargets.targetId} = ${targetId}
      LIMIT 1
      FOR UPDATE OF ${workItems}
    `,
  }),
  resolveDraft: SqlSchema.findOneOption({
    Request: Uuid,
    Result: resolvedItem.Result,
    execute: revisionId => sql`
      UPDATE ${workItems}
      SET ${Table.names(workItems.resolvingRevisionId)} = ${revisionId}, ${Table.names(workItems.updatedAt)} = now()
      WHERE ${workItems.id} = (
        SELECT ${workEvents.itemId}
        FROM ${workEvents}
        JOIN ${linkedItems} ON ${linkedItems.id} = ${workEvents.itemId}
        WHERE ${linkedItems.status} IN (${workStatusOpen}, ${workStatusInProgress})
          AND ${workEvents.relatedId} = ${revisionId}
          AND ${workEvents.kind} = ${workEventFix}
        ORDER BY ${workEvents.id} DESC
        LIMIT 1
      )
        AND ${workItems.status} IN (${workStatusOpen}, ${workStatusInProgress})
      RETURNING ${resolvedItem.columns}
    `,
  }),
})
