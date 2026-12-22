import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { questionContentRevisionKindValues } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { AppReportCategory } from '@inzpro/domain/modules/submissions/app-report'
import {
  QuestionReportKind,
  QuestionReportLocation,
} from '@inzpro/domain/modules/submissions/question-report'
import { WordingCertainty } from '@inzpro/domain/modules/submissions/recalled-question-set'
import {
  Assessment,
  WorkEvent,
  WorkItemCount,
  WorkItemId,
  WorkKind,
  WorkPriority,
  workSourceValues,
  workSourceEliBuild,
  workTargetDocumentEdition,
  workKindEditionReview,
  WorkSourceCount,
  WorkStatus,
  workAssigneeUnassigned,
  workStatusActive,
} from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { offsetQuery } from '~backend/database/OffsetPagination.js'
import * as Table from '~backend/database/Table.js'
import { districtChambers, examSessions } from '~backend/database/tables/exam-calendar.js'
import { users } from '~backend/database/tables/identity.js'
import { editorialRevisions } from '~backend/database/tables/learning-content.js'
import { qualificationPaths } from '~backend/database/tables/qualification-paths.js'
import { staffPermissions } from '~backend/database/tables/staff.js'
import {
  appReports,
  questionReports,
  recalledQuestions,
  recalledQuestionSets,
  workRedactions,
} from '~backend/database/tables/submissions.js'
import {
  workAssessments,
  workEvents,
  workItems,
  workSources,
  workTargets,
} from '~backend/database/tables/work-items.js'

const items = workItems.as('w')

const assignees = users.as('u')

const actors = users.as('a')

const permissions = staffPermissions.as('sp')

const sources = workSources.as('s')

const events = workEvents.as('e')

const reports = questionReports.as('qr')

const applicationReports = appReports.as('ar')

const recalledSets = recalledQuestionSets.as('r')

const recalls = recalledQuestions.as('q')

const assessments = workAssessments.as('wa')

const paths = qualificationPaths.as('p')

const sessions = examSessions.as('es')

const chambers = districtChambers.as('d')

const editorial = editorialRevisions.as('er')

const member = Table.select(assignees.pick('id', 'name'))

const pathChoice = Table.select(qualificationPaths.pick('id', 'name'))

const redactionOriginal = Table.select(workRedactions.pick('original'))

const redaction = Table.select(
  workRedactions.pick('id', 'sourceId', 'field', 'position', 'expiresAt'),
)

const WorkItemRow = Schema.Struct({
  id: WorkItemId,
  title: Schema.OptionFromNullOr(Schema.String),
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
  createdAt: DateTimeUtc,
})

const RecallRow = Schema.Struct({
  sourceId: Uuid,
  position: Schema.Int,
  text: Schema.String,
  note: Schema.OptionFromNullOr(Schema.String),
  wordingCertainty: WordingCertainty,
  assessment: Schema.OptionFromNullOr(Assessment),
  questionId: Schema.OptionFromNullOr(Uuid),
})

const SourceRow = Schema.Struct({
  id: Uuid,
  type: workSources.submissionType,
  path: Schema.OptionFromNullOr(Schema.String),
  category: Schema.OptionFromNullOr(Schema.Union([QuestionReportKind, AppReportCategory])),
  comment: Schema.OptionFromNullOr(Schema.String),
  text: Schema.OptionFromNullOr(Schema.String),
  pageUrl: Schema.OptionFromNullOr(Schema.String),
  clientVersion: Schema.OptionFromNullOr(Schema.String),
  location: Schema.OptionFromNullOr(QuestionReportLocation),
  locationId: Schema.OptionFromNullOr(Uuid),
  revisionId: Schema.OptionFromNullOr(Uuid),
  examSession: Schema.OptionFromNullOr(Schema.String),
  chamber: Schema.OptionFromNullOr(Schema.String),
  examPart: Schema.OptionFromNullOr(ExamPart),
  examDate: Schema.OptionFromNullOr(DateTimeUtc),
  editorReply: Schema.OptionFromNullOr(Schema.String),
})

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

const UnexpiredRedactions = Schema.Struct({ itemId: WorkItemId, now: DateTimeUtc })

const QueueFilter = Schema.Struct({
  status: Schema.optional(Schema.Union([WorkStatus, Schema.Literal(workStatusActive)])),
  kind: Schema.optional(WorkKind),
  priority: Schema.optional(WorkPriority),
  sourceId: Schema.optional(Uuid),
  pathId: Schema.optional(QualificationPathId),
  assigned: Schema.optional(Schema.Union([UserId, Schema.Literal(workAssigneeUnassigned)])),
})

export const makeWorkQueueStatements = (sql: SqlClient.SqlClient) => {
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
      ${items.assigneeId} IS NOT NULL AND NOT (${eligible}) AS needs_reassignment,
      (
        SELECT count(*)::int
        FROM ${sources}
        WHERE ${sources.itemId} = ${items.id}
          AND ${sources.type} IN ${sql.in(workSourceValues)}
      ) AS submission_count
    FROM ${items}
    LEFT JOIN ${assignees} ON ${assignees.id} = ${items.assigneeId}
  `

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

  const targetsOf = (itemId: typeof WorkItemId.Encoded) => sql`(
    SELECT ${workTargets.type}, ${workTargets.targetId}
    FROM ${workTargets}
    WHERE ${workTargets.itemId} = ${itemId}
      AND ${workTargets.type} IN ${sql.in(questionContentRevisionKindValues)}
    UNION
    SELECT ${editorial.type}, ${editorial.questionId}
    FROM ${sources}
    JOIN ${reports} ON ${reports.id} = ${sources.sourceId}
      AND ${sources.type} = 'question_report'
    JOIN ${editorial} ON ${editorial.revisionId} = ${reports.targetRevisionId}
    WHERE ${sources.itemId} = ${itemId}
  ) AS targets`

  const matchingTarget = (targetId: typeof Uuid.Encoded | undefined) =>
    targetId ? sql`WHERE target_id = ${targetId}` : sql``

  const unexpired = ({ itemId, now }: typeof UnexpiredRedactions.Encoded) =>
    sql`
      ${workRedactions.itemId} = ${itemId}
      AND ${workRedactions.expiresAt} > ${now}
    `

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
        ? sql`EXISTS (
            SELECT 1
            FROM ${sources}
            WHERE ${sources.itemId} = ${items.id}
              AND ${sources.sourceId} = ${sourceId}
          )`
        : sql`TRUE`,
      statusFilter,
      kind ? sql`${items.kind} = ${kind}` : sql`TRUE`,
      priority ? sql`${items.priority} = ${priority}` : sql`TRUE`,
      pathId
        ? sql`EXISTS (
            SELECT 1
            FROM ${sources}
            WHERE ${sources.itemId} = ${items.id}
              AND ${sources.pathId} = ${pathId}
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
      Result: workTargets.questionRow,
      sort: {
        columns: { type: sql`type` },
        defaultColumn: 'type',
        uniqueColumn: sql`target_id`,
      },
      rows: ({ itemId, targetId }) => sql`
        SELECT type, target_id
        FROM ${targetsOf(itemId)}
        ${matchingTarget(targetId)}
      `,
    }),
    paginateRedactions: offsetQuery(sql, {
      Request: UnexpiredRedactions,
      Result: redaction.Result,
      sort: {
        columns: { expiresAt: workRedactions.expiresAt },
        defaultColumn: 'expiresAt',
        uniqueColumn: workRedactions.id,
      },
      rows: filter => sql`
        SELECT ${redaction.columns}
        FROM ${workRedactions}
        WHERE ${unexpired(filter)}
      `,
    }),
    findEditionReview: SqlSchema.findOneOption({
      Request: WorkItemId,
      Result: Schema.Struct({
        editionId: workTargets.editionIdSchema,
        buildId: workSources.buildIdSchema,
      }),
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
        columns: { type: sources.type },
        defaultColumn: 'type',
        uniqueColumn: sources.sourceId,
      },
      rows: itemId => sql`
        SELECT
          ${sources.sourceId} AS id,
          ${sources.type},
          ${paths.name} AS path,
          coalesce(${reports.kind}, ${applicationReports.category}) AS category,
          ${reports.comment},
          ${applicationReports.text},
          ${applicationReports.pageUrl},
          coalesce(${reports.clientVersion}, ${applicationReports.clientVersion}) AS client_version,
          ${reports.location},
          ${reports.locationId},
          ${reports.targetRevisionId} AS revision_id,
          ${sessions.name} AS exam_session,
          ${chambers.name} AS chamber,
          ${recalledSets.examPart},
          ${recalledSets.examDate},
          coalesce(${reports.editorReply}, ${applicationReports.editorReply}, ${recalledSets.editorReply}) AS editor_reply
        FROM ${sources}
        LEFT JOIN ${paths} ON ${paths.id} = ${sources.pathId}
        LEFT JOIN ${reports} ON ${sources.type} = 'question_report'
          AND ${reports.id} = ${sources.sourceId}
        LEFT JOIN ${applicationReports} ON ${sources.type} = 'app_report'
          AND ${applicationReports.id} = ${sources.sourceId}
        LEFT JOIN ${recalledSets} ON ${sources.type} = 'recalled_question_set'
          AND ${recalledSets.id} = ${sources.sourceId}
        LEFT JOIN ${sessions} ON ${sessions.id} = ${recalledSets.examSessionId}
        LEFT JOIN ${chambers} ON ${chambers.id} = ${recalledSets.districtChamberId}
        WHERE ${sources.itemId} = ${itemId}
          AND ${sources.type} IN ${sql.in(workSourceValues)}
      `,
    }),
    findOriginal: SqlSchema.findOneOption({
      Request: Schema.Struct({ id: Uuid, itemId: WorkItemId, now: DateTimeUtc }),
      Result: redactionOriginal.Result,
      execute: ({ id, itemId, now }) => sql`
        SELECT ${redactionOriginal.columns}
        FROM ${workRedactions}
        WHERE ${workRedactions.id} = ${id}
          AND ${workRedactions.itemId} = ${itemId}
          AND ${workRedactions.expiresAt} > ${now}
        LIMIT 1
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
    findRecalls: SqlSchema.findAll({
      Request: Schema.Struct({ itemId: WorkItemId, sourceIds: Schema.Array(Uuid) }),
      Result: RecallRow,
      execute: ({ itemId, sourceIds }) => sql`
        SELECT ${sources.sourceId}, q.*, ${assessments.assessment}, ${assessments.questionId}
        FROM ${sources}
        JOIN ${recalls} ON ${recalls.recalledQuestionSetId} = ${sources.sourceId}
        LEFT JOIN ${assessments} ON ${assessments.sourceId} = ${sources.sourceId}
          AND ${assessments.position} = ${recalls.position}
        WHERE ${sources.itemId} = ${itemId}
          AND ${sources.sourceId} IN ${sql.in(sourceIds)}
        ORDER BY ${sources.sourceId}, ${recalls.position}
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
