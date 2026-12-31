import { Uuid } from '@inzpro/domain/common/id'
import { newCandidate, rejectedCandidate } from '@inzpro/domain/modules/candidates/candidate'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { SyllabusEditionId } from '@inzpro/domain/modules/learning-content/syllabus'
import { RecalledQuestionPosition } from '@inzpro/domain/modules/submissions/recalled-question-set'
import {
  assessmentCandidate,
  workKindEditionReview,
  workKindSyllabusReview,
  WorkItemId,
  workKindQuestionIssue,
  workSourceEliBuild,
  WorkSource,
  workSourceValues,
  workStatusInProgress,
  workStatusMerged,
  workStatusOpen,
  WorkStatus,
  workTargetDocumentEdition,
  workTargetSyllabusEdition,
} from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  candidateBatches as batches,
  questionCandidates as candidates,
  candidateLinks,
  developedQuestionReports,
  workAssessments,
  workEvents,
  workItemFixes,
  workItems,
  workSources,
  workTargets,
  workUnattachedSources,
} from '~backend/database/tables/editorial-work.js'
import { advisoryLockKey } from '~backend/runtime/database/AdvisoryLock.js'
import * as Table from '~backend/runtime/database/Table.js'

const originals = workTargets.as('original')

const others = workTargets.as('other')

const successors = workItems.as('successor')

const itemId = Table.select({ id: workItems.id })

const fixedItem = Table.select({ itemId: workItemFixes.itemId })

const publishedFix = Table.select(workItemFixes.pick('itemId', 'linkedAt'))

const lockedItem = Table.select(workItems.pick('id', 'kind', 'status', 'priority', 'assigneeId'))

const latestIssue = Table.select(workItems.pick('id', 'status'))

const target = Table.select(workTargets.pick('type', 'targetId'))

const source = Table.select(workSources.pick('type', 'sourceId', 'questionType', 'questionId'))

const unattachedSource = Table.select(workUnattachedSources.pick('type', 'sourceId'))

const CandidateRow = Schema.Struct({ sourceId: Uuid, position: RecalledQuestionPosition })

const ItemSource = Schema.Struct({ itemId: WorkItemId, sourceId: Uuid })

export const makeWorkItemWriteStatements = (sql: SqlClient.SqlClient) => {
  const activeStatuses = [workStatusOpen, workStatusInProgress]

  const activeItemsAbout = (questionId: typeof Uuid.Encoded) => sql`
    SELECT ${workItems.id} AS id
    FROM ${workItems}
    WHERE ${workItems.status} IN ${sql.in(activeStatuses)}
      AND (
        EXISTS (
          SELECT 1
          FROM ${workTargets}
          WHERE ${workTargets.itemId} = ${workItems.id}
            AND ${workTargets.targetId} = ${questionId}
        )
        OR EXISTS (
          SELECT 1
          FROM ${workSources}
          WHERE ${workSources.itemId} = ${workItems.id}
            AND ${workSources.questionId} = ${questionId}
        )
      )
  `

  return {
    ensureRecallBatch: SqlSchema.findOne({
      Request: batches.insertSchema('origin', 'label', 'recalledSetId'),
      Result: Table.select(batches.pick('id')).Result,
      execute: row => sql`
      INSERT INTO ${batches} ${sql.insert(row)}
      ON CONFLICT (${Table.names(batches.recalledSetId)})
      DO UPDATE SET ${Table.assignExcluded(batches.label)}
      RETURNING ${batches.id}`,
    }),
    addRecall: SqlSchema.findOneOption({
      Request: candidates.insertSchema(
        'batchId',
        'origin',
        'kind',
        'question',
        'metadata',
        'recalledPosition',
      ),
      Result: Table.select(candidates.pick('id')).Result,
      execute: row => sql`
      INSERT INTO ${candidates} ${sql.insert(row)}
      ON CONFLICT (${Table.names(candidates.batchId, candidates.recalledPosition)}) DO NOTHING
      RETURNING ${candidates.id}`,
    }),
    findRecall: SqlSchema.findOne({
      Request: CandidateRow,
      Result: Table.select(candidates.pick('id')).Result,
      execute: ({ sourceId, position }) => sql`
      SELECT ${candidates.id} FROM ${candidates}
      JOIN ${batches} ON ${batches.id}=${candidates.batchId}
      WHERE ${batches.recalledSetId}=${sourceId}
        AND ${candidates.recalledPosition}=${position}`,
    }),
    rejectRecall: SqlSchema.findOneOption({
      Request: Schema.Struct({
        ...CandidateRow.fields,
        status: Schema.Literal(rejectedCandidate),
        from: Schema.Literal(newCandidate),
      }),
      Result: Table.select(candidates.pick('id')).Result,
      execute: ({ sourceId, position, status, from }) => sql`
      UPDATE ${candidates}
      SET ${Table.names(candidates.status)}=${status}
      FROM ${batches}
      WHERE ${batches.id}=${candidates.batchId}
        AND ${batches.recalledSetId}=${sourceId}
        AND ${candidates.recalledPosition}=${position}
        AND ${candidates.status} = ${from}
      RETURNING ${candidates.id}`,
    }),
    linkRecall: SqlSchema.void({
      Request: candidateLinks.insertSchema('candidateId', 'targetId', 'targetType'),
      execute: row => sql`
      INSERT INTO ${candidateLinks} ${sql.insert(row)}
      ON CONFLICT DO NOTHING`,
    }),
    lockTargetsOf: SqlSchema.void({
      Request: WorkItemId,
      execute: id => sql`
        SELECT pg_advisory_xact_lock(
          hashtextextended(${advisoryLockKey('work-target')} || ${workTargets.targetId}::text, 0)
        )
        FROM ${workTargets}
        WHERE ${workTargets.itemId} = ${id}
        ORDER BY ${workTargets.targetId}
      `,
    }),
    lockTarget: SqlSchema.void({
      Request: Uuid,
      execute: targetId => sql`
        SELECT pg_advisory_xact_lock(
          hashtextextended(${advisoryLockKey('work-target', targetId)}, 0)
        )
      `,
    }),
    lockItem: SqlSchema.findOneOption({
      Request: WorkItemId,
      Result: lockedItem.Result,
      execute: id => sql`
        SELECT ${lockedItem.columns}
        FROM ${workItems}
        WHERE ${workItems.id} = ${id}
        FOR NO KEY UPDATE
      `,
    }),
    findTargets: SqlSchema.findAll({
      Request: WorkItemId,
      Result: target.Result,
      execute: id => sql`
        SELECT ${target.columns}
        FROM ${workTargets}
        WHERE ${workTargets.itemId} = ${id}
        ORDER BY ${workTargets.type}, ${workTargets.targetId}
      `,
    }),
    findSources: SqlSchema.findAll({
      Request: WorkItemId,
      Result: Schema.Struct({ ...source.Result.fields, type: WorkSource }),
      execute: id => sql`
        SELECT ${source.columns}
        FROM ${workSources}
        WHERE ${workSources.itemId} = ${id}
          AND ${workSources.type} IN ${sql.in(workSourceValues)}
        ORDER BY ${workSources.sourceId}
      `,
    }),
    findUnattachedSources: SqlSchema.findAll({
      Request: WorkItemId,
      Result: unattachedSource.Result,
      execute: id => sql`
        SELECT ${unattachedSource.columns}
        FROM ${workUnattachedSources}
        WHERE ${workUnattachedSources.itemId} = ${id}
        ORDER BY ${workUnattachedSources.sourceId}
      `,
    }),
    findCandidates: SqlSchema.findAll({
      Request: WorkItemId,
      Result: CandidateRow,
      execute: id => sql`
        SELECT ${workAssessments.sourceId}, ${workAssessments.position}
        FROM ${workAssessments}
        JOIN ${workSources} ON ${workSources.sourceId} = ${workAssessments.sourceId}
        WHERE ${workSources.itemId} = ${id}
          AND ${workAssessments.assessment} = 'candidate'
        ORDER BY ${workAssessments.sourceId}, ${workAssessments.position}
      `,
    }),
    findPublishedFix: SqlSchema.findAll({
      Request: WorkItemId,
      Result: publishedFix.Result,
      execute: id => sql`
        SELECT ${publishedFix.columns}
        FROM ${workItemFixes}
        WHERE ${workItemFixes.itemId} = ${id}
          AND ${workItemFixes.publishedAt} IS NOT NULL
        ORDER BY ${workItemFixes.linkedAt} DESC NULLS LAST
        LIMIT 1
      `,
    }),
    findActiveSuccessor: SqlSchema.findAll({
      Request: WorkItemId,
      Result: itemId.Result,
      execute: id => sql`
        SELECT ${successors.id} AS id
        FROM ${originals}
        JOIN ${others} ON ${others.type} = ${originals.type}
          AND ${others.targetId} = ${originals.targetId}
        JOIN ${successors} ON ${successors.id} = ${others.itemId}
        WHERE ${originals.itemId} = ${id}
          AND ${others.itemId} <> ${id}
          AND ${successors.kind} = ${workKindQuestionIssue}
          AND ${successors.status} IN ${sql.in(activeStatuses)}
        LIMIT 1
      `,
    }),
    lockLatestIssue: SqlSchema.findOneOption({
      Request: Uuid,
      Result: latestIssue.Result,
      execute: questionId => sql`
        SELECT ${latestIssue.columns}
        FROM ${workItems}
        JOIN ${workTargets} ON ${workTargets.itemId} = ${workItems.id}
        WHERE ${workTargets.targetId} = ${questionId}
          AND ${workItems.kind} = ${workKindQuestionIssue}
        ORDER BY (${workItems.status} IN ${sql.in(activeStatuses)}) DESC, ${workItems.id} DESC
        LIMIT 1
        FOR NO KEY UPDATE OF ${workItems}
      `,
    }),
    findFixLinks: SqlSchema.findAll({
      Request: Uuid,
      Result: itemId.Result,
      execute: revisionId => sql`
        SELECT ${workItemFixes.itemId} AS id
        FROM ${workItemFixes}
        WHERE ${workItemFixes.revisionId} = ${revisionId}
          AND ${workItemFixes.linkedAt} IS NOT NULL
        ORDER BY ${workItemFixes.linkedAt} DESC, ${workItemFixes.itemId} DESC
      `,
    }),
    lockTargetsOfQuestion: SqlSchema.void({
      Request: Uuid,
      execute: questionId => sql`
        SELECT pg_advisory_xact_lock(
          hashtextextended(${advisoryLockKey('work-target')} || target_id::text, 0)
        )
        FROM (
          SELECT ${questionId}::uuid AS target_id
          UNION
          SELECT ${workTargets.targetId}
          FROM ${workTargets}
          WHERE ${workTargets.itemId} IN (${activeItemsAbout(questionId)})
        ) AS locked
        ORDER BY target_id
      `,
    }),
    findActiveItemsAbout: SqlSchema.findAll({
      Request: Uuid,
      Result: itemId.Result,
      execute: questionId => sql`${activeItemsAbout(questionId)} ORDER BY id`,
    }),
    lockEditionReviews: SqlSchema.findAll({
      Request: DocumentEditionId,
      Result: itemId.Result,
      execute: editionId => sql`
        SELECT ${workItems.id} AS id
        FROM ${workItems}
        JOIN ${workTargets} ON ${workTargets.itemId} = ${workItems.id}
        WHERE ${workTargets.targetId} = ${editionId}
          AND ${workTargets.type} = ${workTargetDocumentEdition}
          AND ${workItems.kind} = ${workKindEditionReview}
          AND ${workItems.status} IN ${sql.in(activeStatuses)}
        ORDER BY ${workItems.id}
        FOR NO KEY UPDATE OF ${workItems}
      `,
    }),
    lockSyllabusReviews: SqlSchema.findAll({
      Request: SyllabusEditionId,
      Result: itemId.Result,
      execute: editionId => sql`
        SELECT ${workItems.id} AS id
        FROM ${workItems}
        JOIN ${workTargets} ON ${workTargets.itemId} = ${workItems.id}
        WHERE ${workTargets.targetId} = ${editionId}
          AND ${workTargets.type} = ${workTargetSyllabusEdition}
          AND ${workItems.kind} = ${workKindSyllabusReview}
          AND ${workItems.status} IN ${sql.in(activeStatuses)}
        ORDER BY ${workItems.id}
        FOR NO KEY UPDATE OF ${workItems}
      `,
    }),
    findBuildReview: SqlSchema.findAll({
      Request: EliBuildId,
      Result: fixedItem.Result,
      execute: buildId => sql`
        SELECT ${workSources.itemId} AS item_id
        FROM ${workSources}
        WHERE ${workSources.type} = ${workSourceEliBuild}
          AND ${workSources.sourceId} = ${buildId}
      `,
    }),
    addItem: SqlSchema.findOne({
      Request: workItems.insertSchema(
        'kind',
        'title',
        'description',
        'priority',
        'status',
        'previousId',
        'questionId',
      ),
      Result: itemId.Result,
      execute: values => sql`
        INSERT INTO ${workItems} ${sql.insert(values)}
        RETURNING ${itemId.columns}
      `,
    }),
    addSource: SqlSchema.void({
      Request: workSources.insertSchema(
        'itemId',
        'type',
        'sourceId',
        'pathId',
        'questionType',
        'questionId',
      ),
      execute: values => sql`INSERT INTO ${workSources} ${sql.insert(values)}`,
    }),
    addBuildSource: SqlSchema.void({
      Request: workSources.insertSchema('itemId', 'sourceId'),
      execute: ({ itemId, sourceId }) => sql`
        INSERT INTO ${workSources} ${sql.insert({ itemId, type: workSourceEliBuild, sourceId })}
      `,
    }),
    addTarget: SqlSchema.void({
      Request: workTargets.insertSchema('itemId', 'type', 'targetId'),
      execute: values => sql`
        INSERT INTO ${workTargets} ${sql.insert(values)}
        ON CONFLICT DO NOTHING
      `,
    }),
    addUnattachedSources: SqlSchema.void({
      Request: Schema.NonEmptyArray(
        workUnattachedSources.insertSchema('itemId', 'type', 'sourceId', 'pathId'),
      ),
      execute: values => sql`INSERT INTO ${workUnattachedSources} ${sql.insert(values)}`,
    }),
    keepDetachedSource: SqlSchema.void({
      Request: ItemSource,
      execute: ({ itemId, sourceId }) => sql`
        INSERT INTO ${workUnattachedSources} (${Table.names(workUnattachedSources.itemId, workUnattachedSources.type, workUnattachedSources.sourceId, workUnattachedSources.pathId)})
        SELECT ${workSources.itemId}, ${workSources.type}, ${workSources.sourceId}, ${workSources.pathId}
        FROM ${workSources}
        WHERE ${workSources.itemId} = ${itemId}
          AND ${workSources.sourceId} = ${sourceId}
      `,
    }),
    moveUnattachedSources: SqlSchema.void({
      Request: Schema.Struct({ from: WorkItemId, to: WorkItemId }),
      execute: ({ from, to }) => sql`
        UPDATE ${workUnattachedSources}
        SET ${Table.names(workUnattachedSources.itemId)} = ${to}
        WHERE ${workUnattachedSources.itemId} = ${from}
      `,
    }),
    deleteSource: SqlSchema.void({
      Request: ItemSource,
      execute: ({ itemId, sourceId }) => sql`
        DELETE FROM ${workSources}
        WHERE ${workSources.itemId} = ${itemId}
          AND ${workSources.sourceId} = ${sourceId}
      `,
    }),
    moveSource: SqlSchema.void({
      Request: Schema.Struct({ ...ItemSource.fields, toItemId: WorkItemId }),
      execute: ({ itemId, toItemId, sourceId }) => sql`
        UPDATE ${workSources}
        SET ${Table.names(workSources.itemId)} = ${toItemId}
        WHERE ${workSources.itemId} = ${itemId}
          AND ${workSources.sourceId} = ${sourceId}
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
      Request: Schema.Struct({ id: WorkItemId, status: WorkStatus }),
      execute: ({ id, status }) => sql`
        UPDATE ${workItems}
        SET ${Table.names(workItems.status)} = ${status}
        WHERE ${workItems.id} = ${id}
      `,
    }),
    markMerged: SqlSchema.void({
      Request: Schema.Struct({ id: WorkItemId, into: WorkItemId }),
      execute: ({ id, into }) => sql`
        UPDATE ${workItems}
        SET ${Table.names(workItems.status)} = ${workStatusMerged}, ${Table.names(workItems.mergedInto)} = ${into}
        WHERE ${workItems.id} = ${id}
      `,
    }),
    copyFixes: SqlSchema.void({
      Request: Schema.Struct({ from: WorkItemId, to: WorkItemId }),
      execute: ({ from, to }) => sql`
        INSERT INTO ${workItemFixes} (${Table.names(workItemFixes.itemId, workItemFixes.revisionId, workItemFixes.linkedAt, workItemFixes.publishedAt)})
        SELECT ${to}, ${workItemFixes.revisionId}, ${workItemFixes.linkedAt}, ${workItemFixes.publishedAt}
        FROM ${workItemFixes}
        WHERE ${workItemFixes.itemId} = ${from}
        ON CONFLICT DO NOTHING
      `,
    }),
    saveFix: SqlSchema.void({
      Request: workItemFixes.insertSchema('itemId', 'revisionId', 'linkedAt'),
      execute: values => sql`
        INSERT INTO ${workItemFixes} ${sql.insert(values)}
        ON CONFLICT (${Table.names(workItemFixes.itemId, workItemFixes.revisionId)})
        DO UPDATE SET ${Table.assignExcluded(workItemFixes.linkedAt)}
      `,
    }),
    publishFix: SqlSchema.void({
      Request: workItemFixes.insertSchema('itemId', 'revisionId', 'linkedAt', 'publishedAt'),
      execute: values => sql`
        INSERT INTO ${workItemFixes} ${sql.insert(values)}
        ON CONFLICT (${Table.names(workItemFixes.itemId, workItemFixes.revisionId)})
        DO UPDATE SET ${Table.assignExcluded(workItemFixes.publishedAt)}
      `,
    }),
    linkDevelopedQuestion: SqlSchema.void({
      Request: developedQuestionReports.insertSchema('sourceId', 'position', 'questionId'),
      execute: row => sql`
        INSERT INTO ${developedQuestionReports} ${sql.insert(row)}
        ON CONFLICT DO NOTHING
      `,
    }),
    saveAssessment: SqlSchema.void({
      Request: workAssessments.insertSchema('sourceId', 'position', 'assessment', 'questionId'),
      execute: values => sql`
        WITH corrected AS (
          DELETE FROM ${developedQuestionReports}
          WHERE ${developedQuestionReports.sourceId} = ${values.sourceId}
            AND ${developedQuestionReports.position} = ${values.position}
            AND ${values.assessment} <> ${assessmentCandidate}
        )
        INSERT INTO ${workAssessments} ${sql.insert(values)}
        ON CONFLICT (${Table.names(workAssessments.sourceId, workAssessments.position)})
        DO UPDATE SET ${Table.assignExcluded(workAssessments.assessment, workAssessments.questionId)}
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
        'reason',
      ),
      execute: values => sql`INSERT INTO ${workEvents} ${sql.insert(values)}`,
    }),
  }
}
