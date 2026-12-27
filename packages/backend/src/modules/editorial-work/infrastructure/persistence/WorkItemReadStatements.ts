import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import {
  QuestionContentRevisionKind,
  questionContentRevisionKindValues,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { SyllabusEditionId } from '@inzpro/domain/modules/learning-content/syllabus'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RecalledQuestionPosition } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { ChamberDataReason } from '@inzpro/domain/modules/work-items/chamber-data-check'
import {
  Assessment,
  WorkEvent,
  WorkItemCount,
  WorkItemId,
  WorkKind,
  WorkPriority,
  workSourceValues,
  WorkSource,
  workSourceEliBuild,
  workTargetDocumentEdition,
  workTargetSyllabusEdition,
  workKindEditionReview,
  workKindSyllabusReview,
  workKindPersonalDataCheck,
  WorkSourceCount,
  WorkStatus,
  workAssigneeUnassigned,
  workStatusActive,
} from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  workAssessments,
  workChamberDataChecks,
  workEvents,
  workItemFixes,
  workItems,
  workSources,
  workTargets,
  workUnattachedSources,
} from '~backend/database/tables/editorial-work.js'
import { users } from '~backend/database/tables/identity.js'
import { qualificationPaths } from '~backend/database/tables/qualifications.js'
import { staffPermissions } from '~backend/database/tables/staff.js'
import { offsetQuery } from '~backend/runtime/database/OffsetPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

const items = workItems.as('w')

const assignees = users.as('u')

const actors = users.as('a')

const permissions = staffPermissions.as('sp')

const sources = workSources.as('s')

const unattached = workUnattachedSources.as('us')

const events = workEvents.as('e')

const paths = qualificationPaths.as('p')

const fixes = workItemFixes.as('f')

const chamberChecks = workChamberDataChecks.as('c')

const member = Table.select(assignees.pick('id', 'name'))

const pathChoice = Table.select(qualificationPaths.pick('id', 'name'))

const WorkItemRow = Schema.Struct({
  id: WorkItemId,
  title: Schema.OptionFromNullOr(Schema.String),
  chamberDataReason: Schema.OptionFromNullOr(ChamberDataReason),
  description: Schema.String,
  kind: WorkKind,
  status: WorkStatus,
  priority: WorkPriority,
  assigneeId: Schema.OptionFromNullOr(UserId),
  assigneeName: Schema.OptionFromNullOr(Schema.String),
  needsReassignment: Schema.Boolean,
  submissionCount: WorkSourceCount,
  createdAt: DateTimeUtc,
  updatedAt: DateTimeUtc,
  previousId: Schema.OptionFromNullOr(WorkItemId),
  resolvingRevisionId: Schema.OptionFromNullOr(Uuid),
  mergedInto: Schema.OptionFromNullOr(WorkItemId),
})

const HistoryRow = Schema.Struct({
  id: Uuid,
  kind: WorkEvent,
  actor: Schema.OptionFromNullOr(Schema.String),
  value: Schema.OptionFromNullOr(Schema.String),
  sourceId: Schema.OptionFromNullOr(Uuid),
  relatedId: Schema.OptionFromNullOr(Uuid),
  assignee: Schema.OptionFromNullOr(Schema.String),
  position: Schema.OptionFromNullOr(Schema.Int),
  reason: Schema.OptionFromNullOr(Schema.String),
  createdAt: DateTimeUtc,
})

const SourceRow = Schema.Struct({
  id: Uuid,
  type: WorkSource,
  path: Schema.OptionFromNullOr(Schema.String),
  attached: Schema.Boolean,
})

const AssessmentRow = Schema.Struct({
  sourceId: Uuid,
  position: RecalledQuestionPosition,
  assessment: Assessment,
  questionId: Schema.OptionFromNullOr(Uuid),
})

const TargetRow = Schema.Struct({ type: QuestionContentRevisionKind, targetId: Uuid })

const Counts = Schema.Struct({ mine: WorkItemCount, unassigned: WorkItemCount })

const AssigneeFilter = Schema.Struct({
  search: Schema.optional(Schema.String),
  id: Schema.optional(UserId),
})

const PathFilter = Schema.Struct({
  search: Schema.optional(Schema.String),
  id: Schema.optional(QualificationPathId),
})

const TargetFilter = Schema.Struct({ itemId: WorkItemId, targetId: Schema.optional(Uuid) })

const QueueFilter = Schema.Struct({
  status: Schema.optional(Schema.Union([WorkStatus, Schema.Literal(workStatusActive)])),
  kind: Schema.optional(WorkKind),
  priority: Schema.optional(WorkPriority),
  sourceId: Schema.optional(Uuid),
  pathId: Schema.optional(QualificationPathId),
  assigned: Schema.optional(Schema.Union([UserId, Schema.Literal(workAssigneeUnassigned)])),
})

export const makeWorkItemReadStatements = (sql: SqlClient.SqlClient) => {
  const eligible = sql`${assignees.deletionRequestedAt} IS NULL
    AND (
      ${assignees.role} = 'admin'
      OR (
        ${assignees.role} = 'staff'
        AND EXISTS (
          SELECT 1
          FROM ${permissions}
          WHERE ${permissions.userId} = ${assignees.id}
            AND ${permissions.permission} = ${workItemsHandlePermission}
        )
      )
    )`

  const selectItems = sql`
    SELECT
      w.*,
      ${assignees.name} AS assignee_name,
      ${chamberChecks.reason} AS chamber_data_reason,
      ${items.assigneeId} IS NOT NULL AND NOT (${eligible}) AS needs_reassignment,
      (
        SELECT count(*)::int
        FROM ${sources}
        WHERE ${sources.itemId} = ${items.id}
          AND ${sources.type} IN ${sql.in(workSourceValues)}
      ) + (
        SELECT count(*)::int
        FROM ${unattached}
        WHERE ${unattached.itemId} = ${items.id}
          AND ${items.kind} = ${workKindPersonalDataCheck}
      ) AS submission_count,
      (
        SELECT ${fixes.revisionId}
        FROM ${fixes}
        WHERE ${fixes.itemId} = ${items.id}
          AND ${fixes.publishedAt} IS NOT NULL
        ORDER BY ${fixes.publishedAt} DESC, ${fixes.revisionId} DESC
        LIMIT 1
      ) AS resolving_revision_id
    FROM ${items}
    LEFT JOIN ${assignees} ON ${assignees.id} = ${items.assigneeId}
    LEFT JOIN ${chamberChecks} ON ${chamberChecks.itemId} = ${items.id}
  `

  const questionsOf = (itemId: typeof WorkItemId.Encoded) => sql`(
    SELECT ${workTargets.type}, ${workTargets.targetId}
    FROM ${workTargets}
    WHERE ${workTargets.itemId} = ${itemId}
      AND ${workTargets.type} IN ${sql.in(questionContentRevisionKindValues)}
    UNION
    SELECT ${sources.questionType} AS type, ${sources.questionId} AS target_id
    FROM ${sources}
    WHERE ${sources.itemId} = ${itemId}
      AND ${sources.questionId} IS NOT NULL
  ) AS questions`

  const matchingAssignees = (filter: typeof AssigneeFilter.Encoded) => {
    const search = filter.search?.trim()

    return sql.and([
      sql`${eligible}`,
      search ? sql`strpos(lower(${assignees.name}), lower(${search})) > 0` : sql`true`,
      filter.id ? sql`${assignees.id} = ${filter.id}` : sql`true`,
    ])
  }

  const matchingPaths = (filter: typeof PathFilter.Encoded) => {
    const search = filter.search?.trim()

    return sql.and([
      search ? sql`strpos(lower(${qualificationPaths.name}), lower(${search})) > 0` : sql`true`,
      filter.id ? sql`${qualificationPaths.id} = ${filter.id}` : sql`true`,
    ])
  }

  const queueConditions = ({
    status,
    kind,
    priority,
    sourceId,
    pathId,
    assigned,
  }: typeof QueueFilter.Encoded) => {
    let statusFilter = status ? sql`${items.status} = ${status}` : sql`TRUE`

    if (status === workStatusActive) {
      statusFilter = sql`${items.status} IN ('open', 'in_progress')`
    }

    let assigneeFilter = assigned ? sql`${items.assigneeId} = ${assigned}` : sql`TRUE`

    if (assigned === workAssigneeUnassigned) {
      assigneeFilter = sql`${items.assigneeId} IS NULL`
    }

    return sql.and([
      sourceId
        ? sql`(
            EXISTS (
              SELECT 1
              FROM ${sources}
              WHERE ${sources.itemId} = ${items.id}
                AND ${sources.sourceId} = ${sourceId}
            )
            OR EXISTS (
              SELECT 1
              FROM ${unattached}
              WHERE ${unattached.itemId} = ${items.id}
                AND ${unattached.sourceId} = ${sourceId}
            )
          )`
        : sql`TRUE`,
      statusFilter,
      kind ? sql`${items.kind} = ${kind}` : sql`TRUE`,
      priority ? sql`${items.priority} = ${priority}` : sql`TRUE`,
      pathId
        ? sql`(
            EXISTS (
              SELECT 1
              FROM ${sources}
              WHERE ${sources.itemId} = ${items.id}
                AND ${sources.pathId} = ${pathId}
            )
            OR (
              ${items.kind} = ${workKindPersonalDataCheck}
              AND EXISTS (
                SELECT 1
                FROM ${unattached}
                WHERE ${unattached.itemId} = ${items.id}
                  AND ${unattached.pathId} = ${pathId}
              )
            )
          )`
        : sql`TRUE`,
      assigneeFilter,
    ])
  }

  return {
    paginateItems: offsetQuery(sql, {
      Request: QueueFilter,
      Result: WorkItemRow,
      sort: {
        columns: {
          priority: sql`array_position(ARRAY['urgent', 'high', 'normal', 'low'], ${items.priority})`,
          createdAt: items.createdAt,
        },
        defaultColumn: 'priority',
        uniqueColumn: sql`(${items.createdAt}, ${items.id})`,
      },
      rows: filter => sql`
        ${selectItems}
        WHERE ${queueConditions(filter)}
      `,
    }),
    paginatePaths: offsetQuery(sql, {
      Request: PathFilter,
      Result: pathChoice.Result,
      sort: {
        columns: { name: qualificationPaths.name },
        defaultColumn: 'name',
        uniqueColumn: qualificationPaths.id,
      },
      rows: filter => sql`
        SELECT ${pathChoice.columns}
        FROM ${qualificationPaths}
        WHERE ${matchingPaths(filter)}
      `,
    }),
    paginateMembers: offsetQuery(sql, {
      Request: AssigneeFilter,
      Result: member.Result,
      sort: {
        columns: { name: assignees.name },
        defaultColumn: 'name',
        uniqueColumn: assignees.id,
      },
      rows: filter => sql`
        SELECT ${member.columns}
        FROM ${assignees}
        WHERE ${matchingAssignees(filter)}
      `,
    }),
    paginateHistory: offsetQuery(sql, {
      Request: WorkItemId,
      Result: HistoryRow,
      sort: {
        columns: { createdAt: events.createdAt },
        defaultColumn: 'createdAt',
        uniqueColumn: events.id,
        defaultDirection: 'desc',
      },
      rows: itemId => sql`
        SELECT e.*, ${actors.name} AS actor, ${assignees.name} AS assignee
        FROM ${events}
        LEFT JOIN ${actors} ON ${actors.id} = ${events.actorId}
        LEFT JOIN ${assignees} ON ${assignees.id} = ${events.assigneeId}
        WHERE ${events.itemId} = ${itemId}
      `,
    }),
    paginateTargets: offsetQuery(sql, {
      Request: TargetFilter,
      Result: TargetRow,
      sort: {
        columns: { type: sql`type` },
        defaultColumn: 'type',
        uniqueColumn: sql`target_id`,
      },
      rows: ({ itemId, targetId }) => sql`
        SELECT type, target_id
        FROM ${questionsOf(itemId)}
        WHERE ${targetId ? sql`target_id = ${targetId}` : sql`TRUE`}
      `,
    }),
    findSyllabusReview: SqlSchema.findOneOption({
      Request: WorkItemId,
      Result: Schema.Struct({ editionId: SyllabusEditionId }),
      execute: id => sql`
        SELECT ${workTargets.targetId} AS edition_id
        FROM ${items}
        JOIN ${workTargets} ON ${workTargets.itemId} = ${items.id}
          AND ${workTargets.type} = ${workTargetSyllabusEdition}
        WHERE ${items.id} = ${id}
          AND ${items.kind} = ${workKindSyllabusReview}
        LIMIT 1
      `,
    }),
    findEditionReview: SqlSchema.findOneOption({
      Request: WorkItemId,
      Result: Schema.Struct({ editionId: DocumentEditionId, buildId: EliBuildId }),
      execute: id => sql`
        SELECT ${workTargets.targetId} AS edition_id, ${sources.sourceId} AS build_id
        FROM ${items}
        JOIN ${workTargets} ON ${workTargets.itemId} = ${items.id}
          AND ${workTargets.type} = ${workTargetDocumentEdition}
        JOIN ${sources} ON ${sources.itemId} = ${items.id}
          AND ${sources.type} = ${workSourceEliBuild}
        WHERE ${items.id} = ${id}
          AND ${items.kind} = ${workKindEditionReview}
        LIMIT 1
      `,
    }),
    paginateSources: offsetQuery(sql, {
      Request: WorkItemId,
      Result: SourceRow,
      sort: {
        columns: { type: sql`(NOT attached, type)` },
        defaultColumn: 'type',
        uniqueColumn: sql`id`,
      },
      rows: itemId => sql`
        SELECT *
        FROM (
          SELECT ${sources.sourceId} AS id, ${sources.type}, ${paths.name} AS path, TRUE AS attached
          FROM ${sources}
          LEFT JOIN ${paths} ON ${paths.id} = ${sources.pathId}
          WHERE ${sources.itemId} = ${itemId}
            AND ${sources.type} IN ${sql.in(workSourceValues)}
          UNION ALL
          SELECT ${unattached.sourceId} AS id, ${unattached.type}, ${paths.name} AS path, FALSE AS attached
          FROM ${unattached}
          LEFT JOIN ${paths} ON ${paths.id} = ${unattached.pathId}
          WHERE ${unattached.itemId} = ${itemId}
        ) AS shown
      `,
    }),
    findCounts: SqlSchema.findOne({
      Request: UserId,
      Result: Counts,
      execute: userId => sql`
        SELECT
          count(*) FILTER (WHERE ${workItems.assigneeId} = ${userId})::int AS mine,
          count(*) FILTER (WHERE ${workItems.assigneeId} IS NULL)::int AS unassigned
        FROM ${workItems}
        WHERE ${workItems.status} IN ('open', 'in_progress')
      `,
    }),
    findAssessments: SqlSchema.findAll({
      Request: Schema.Array(Uuid),
      Result: AssessmentRow,
      execute: sourceIds => sql`
        SELECT ${workAssessments.sourceId}, ${workAssessments.position}, ${workAssessments.assessment}, ${workAssessments.questionId}
        FROM ${workAssessments}
        WHERE ${workAssessments.sourceId} IN ${sql.in(sourceIds)}
        ORDER BY ${workAssessments.sourceId}, ${workAssessments.position}
      `,
    }),
    findItem: SqlSchema.findOneOption({
      Request: WorkItemId,
      Result: WorkItemRow,
      execute: id => sql`
        ${selectItems}
        WHERE ${items.id} = ${id}
        LIMIT 1
      `,
    }),
  }
}
