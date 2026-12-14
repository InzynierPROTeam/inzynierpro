import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { AppReportCategory } from '@inzpro/domain/modules/submissions/app-report'
import {
  QuestionReportKind,
  QuestionReportLocation,
} from '@inzpro/domain/modules/submissions/question-report'
import { WordingCertainty } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { recalledQuestionSetSubmission } from '@inzpro/domain/modules/submissions/submission'
import {
  WorkItemCount,
  WorkSourceCount,
  RedactionField,
  WorkKind,
  WorkPriority,
  WorkStatus,
  WorkItemId,
  WorkEvent,
  WorkSource,
  Assessment,
  workAssigneeMe,
  workAssigneeUnassigned,
  workStatusActive,
} from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Layer, Schema, Array as Arr, Option, DateTime } from 'effect'
import { SqlClient } from 'effect/sql'
import { makeOffsetPaginator, mapOffsetPage } from '~api/lib/offset-pagination.js'

import { WorkError } from '../application/errors.js'
import { WorkReader } from '../application/work.reader.js'

const WorkItemRows = Schema.Array(
  Schema.Struct({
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
    mergedInto: Schema.OptionFromNullOr(WorkItemId),
  }),
)

const HistoryRows = Schema.Array(
  Schema.Struct({
    id: Uuid,
    kind: WorkEvent,
    actor: Schema.OptionFromNullOr(Schema.String),
    value: Schema.OptionFromNullOr(Schema.String),
    sourceId: Schema.OptionFromNullOr(Uuid),
    relatedId: Schema.OptionFromNullOr(Uuid),
    assignee: Schema.OptionFromNullOr(Schema.String),
    position: Schema.OptionFromNullOr(Schema.Int),
    createdAt: DateTimeUtc,
  }),
)

const RecallRows = Schema.Array(
  Schema.Struct({
    sourceId: Uuid,
    position: Schema.Int,
    text: Schema.String,
    note: Schema.OptionFromNullOr(Schema.String),
    wordingCertainty: WordingCertainty,
    assessment: Schema.OptionFromNullOr(Assessment),
    questionId: Schema.OptionFromNullOr(Uuid),
  }),
)

const SourceRows = Schema.Array(
  Schema.Struct({
    id: Uuid,
    type: WorkSource,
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
  }),
)

const MemberRows = Schema.Array(Schema.Struct({ id: UserId, name: Schema.String }))
const ChoiceRows = Schema.Array(Schema.Struct({ id: QualificationPathId, name: Schema.String }))

const TargetRows = Schema.Array(
  Schema.Struct({ type: QuestionContentRevisionKind, targetId: Uuid }),
)

const RedactionRows = Schema.Array(
  Schema.Struct({
    id: Uuid,
    sourceId: Uuid,
    field: RedactionField,
    position: Schema.Int,
    expiresAt: DateTimeUtc,
  }),
)

const Counts = Schema.Tuple([Schema.Struct({ mine: WorkItemCount, unassigned: WorkItemCount })])

export const WorkReaderLive = Layer.effect(
  WorkReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const paginate = makeOffsetPaginator(sql, {
      columns: {
        priority: sql`array_position(ARRAY['urgent','high','normal','low'],w.priority)`,
        createdAt: sql`w.created_at`,
      },
      defaultColumn: 'priority',
      uniqueColumn: sql`(w.created_at,w.id)`,
    })

    const paginatePaths = makeOffsetPaginator(sql, {
      columns: { name: sql`name` },
      defaultColumn: 'name',
      uniqueColumn: sql`id`,
    })

    const paginateMembers = makeOffsetPaginator(sql, {
      columns: { name: sql`u.name` },
      defaultColumn: 'name',
      uniqueColumn: sql`u.id`,
    })

    const paginateHistory = makeOffsetPaginator(sql, {
      columns: { createdAt: sql`e.created_at` },
      defaultColumn: 'createdAt',
      uniqueColumn: sql`e.id`,
      defaultDirection: 'desc',
    })

    const paginateTargets = makeOffsetPaginator(sql, {
      columns: { type: sql`type` },
      defaultColumn: 'type',
      uniqueColumn: sql`target_id`,
    })

    const paginateRedactions = makeOffsetPaginator(sql, {
      columns: { expiresAt: sql`expires_at` },
      defaultColumn: 'expiresAt',
      uniqueColumn: sql`id`,
    })

    const paginateSources = makeOffsetPaginator(sql, {
      columns: { type: sql`s.type` },
      defaultColumn: 'type',
      uniqueColumn: sql`s.source_id`,
    })

    const eligible = sql`u.deletion_requested_at IS NULL AND (u.role='admin' OR
      (u.role='staff' AND EXISTS(
        SELECT 1 FROM staff_permissions p WHERE p.user_id=u.id AND p.permission=${workItemsHandlePermission}
      )))`

    const select = sql`SELECT w.*,u.name AS assignee_name,
      w.assignee_id IS NOT NULL AND NOT (${eligible}) AS needs_reassignment,
      (SELECT count(*)::int FROM work_sources s WHERE s.item_id=w.id) AS submission_count
      FROM work_items w LEFT JOIN users u ON u.id=w.assignee_id`

    return WorkReader.of({
      original: Effect.fn('WorkReader.original')((item, id, now) => {
        const timestamp = DateTime.formatIso(now)

        return sql`SELECT original FROM work_redactions r WHERE r.id=${id} AND r.item_id=${item} AND r.expires_at>${timestamp} LIMIT 1`.pipe(
          Effect.flatMap(
            Schema.decodeUnknownEffect(Schema.Array(Schema.Struct({ original: Schema.String }))),
          ),
          Effect.map(rows => Option.map(Arr.head(rows), row => row.original)),
          Effect.mapError(cause => new WorkError({ cause })),
        )
      }),
      counts: Effect.fn('WorkReader.counts')(
        function* (user) {
          const [counts] =
            yield* sql`SELECT count(*) FILTER(WHERE assignee_id=${user})::int AS mine,count(*) FILTER(WHERE assignee_id IS NULL)::int AS unassigned
 FROM work_items
 WHERE status IN ('open','in_progress')`.pipe(Effect.flatMap(Schema.decodeUnknownEffect(Counts)))

          return counts
        },
        Effect.mapError(cause => new WorkError({ cause })),
      ),
      assignees: Effect.fn('WorkReader.assignees')(
        function* (filter) {
          const search = filter.search?.trim()

          const where = sql.and([
            sql`${eligible}`,
            search ? sql`strpos(lower(u.name),lower(${search}))>0` : sql`true`,
            filter.id ? sql`u.id=${filter.id}` : sql`true`,
          ])

          return yield* paginateMembers(filter, {
            count: sql`SELECT count(*)::int AS total FROM users u WHERE ${where}`,
            select: ({ orderBy, limit, offset }) =>
              sql`SELECT id,name FROM users u WHERE ${where} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
                Effect.flatMap(Schema.decodeUnknownEffect(MemberRows)),
              ),
          })
        },
        Effect.mapError(cause => new WorkError({ cause })),
      ),
      paths: Effect.fn('WorkReader.paths')(
        function* (filter) {
          const search = filter.search?.trim()

          const where = sql.and([
            search ? sql`strpos(lower(name),lower(${search}))>0` : sql`true`,
            filter.id ? sql`id=${filter.id}` : sql`true`,
          ])

          return yield* paginatePaths(filter, {
            count: sql`SELECT count(*)::int AS total FROM qualification_paths WHERE ${where}`,
            select: ({ orderBy, limit, offset }) =>
              sql`SELECT id,name FROM qualification_paths WHERE ${where} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
                Effect.flatMap(Schema.decodeUnknownEffect(ChoiceRows)),
              ),
          })
        },
        Effect.mapError(cause => new WorkError({ cause })),
      ),
      history: Effect.fn('WorkReader.history')(
        function* (id, filter) {
          return yield* paginateHistory(filter, {
            count: sql`SELECT count(*)::int AS total FROM work_events e WHERE e.item_id=${id}`,
            select: ({ orderBy, limit, offset }) =>
              sql`SELECT e.*,a.name AS actor,u.name AS assignee
 FROM work_events e
 LEFT JOIN users a ON a.id=e.actor_id
 LEFT JOIN users u ON u.id=e.assignee_id
 WHERE item_id=${id}
 ORDER BY ${orderBy}
 LIMIT ${limit} OFFSET ${offset}`.pipe(Effect.flatMap(Schema.decodeUnknownEffect(HistoryRows))),
          })
        },
        Effect.mapError(cause => new WorkError({ cause })),
      ),
      sources: Effect.fn('WorkReader.sources')(
        function* (id, filter) {
          const sources = yield* paginateSources(filter, {
            count: sql`SELECT count(*)::int AS total FROM work_sources s WHERE s.item_id=${id}`,
            select: ({ orderBy, limit, offset }) =>
              sql`SELECT s.source_id AS id,s.type,p.name AS path,coalesce(q.kind,a.category) AS category,
 q.comment,a.text,a.page_url,coalesce(q.client_version,a.client_version) AS client_version,
 q.location,q.location_id,q.target_revision_id AS revision_id,
 e.name AS exam_session,d.name AS chamber,r.exam_part,r.exam_date,
 coalesce(q.editor_reply,a.editor_reply,r.editor_reply) AS editor_reply
 FROM work_sources s
 LEFT JOIN qualification_paths p ON p.id=s.path_id
 LEFT JOIN question_reports q ON s.type='question_report' AND q.id=s.source_id
 LEFT JOIN app_reports a ON s.type='app_report' AND a.id=s.source_id
 LEFT JOIN recalled_question_sets r ON s.type='recalled_question_set' AND r.id=s.source_id
 LEFT JOIN exam_sessions e ON e.id=r.exam_session_id
 LEFT JOIN district_chambers d ON d.id=r.district_chamber_id
 WHERE s.item_id=${id}
 ORDER BY ${orderBy}
 LIMIT ${limit} OFFSET ${offset}`.pipe(Effect.flatMap(Schema.decodeUnknownEffect(SourceRows))),
          })

          const recallIds = sources.data
            .filter(source => source.type === recalledQuestionSetSubmission)
            .map(source => source.id)

          const recalls = Arr.isReadonlyArrayNonEmpty(recallIds)
            ? yield* sql`SELECT s.source_id,q.*,a.assessment,a.question_id
 FROM work_sources s
 JOIN recalled_questions q ON q.recalled_question_set_id=s.source_id
 LEFT JOIN work_assessments a ON a.source_id=s.source_id AND a.position=q.position
 WHERE s.item_id=${id} AND s.source_id IN ${sql.in(recallIds)}
 ORDER BY s.source_id,q.position`.pipe(Effect.flatMap(Schema.decodeUnknownEffect(RecallRows)))
            : []

          return mapOffsetPage(sources, source => ({
            ...source,
            recalls: recalls.filter(recall => recall.sourceId === source.id),
          }))
        },
        Effect.mapError(cause => new WorkError({ cause })),
      ),
      item: Effect.fn('WorkReader.item')(
        function* (id) {
          const items = yield* sql`${select} WHERE w.id=${id} LIMIT 1`.pipe(
            Effect.flatMap(Schema.decodeUnknownEffect(WorkItemRows)),
          )

          return Arr.head(items)
        },
        Effect.mapError(cause => new WorkError({ cause })),
      ),
      targets: Effect.fn('WorkReader.targets')(
        function* (id, filter) {
          const targets = sql`(SELECT type,target_id FROM work_targets WHERE item_id=${id}
 UNION SELECT e.type,e.question_id FROM work_sources s
 JOIN question_reports q ON q.id=s.source_id AND s.type='question_report'
 JOIN editorial_revisions e ON e.revision_id=q.target_revision_id
 WHERE s.item_id=${id}) AS targets`

          const where = filter.targetId ? sql`WHERE target_id=${filter.targetId}` : sql``

          return yield* paginateTargets(filter, {
            count: sql`SELECT count(*)::int AS total FROM ${targets} ${where}`,
            select: ({ orderBy, limit, offset }) =>
              sql`SELECT type,target_id FROM ${targets} ${where} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
                Effect.flatMap(Schema.decodeUnknownEffect(TargetRows)),
              ),
          })
        },
        Effect.mapError(cause => new WorkError({ cause })),
      ),
      redactions: Effect.fn('WorkReader.redactions')(
        function* (id, now, filter) {
          const timestamp = DateTime.formatIso(now)
          const where = sql`item_id=${id} AND expires_at>${timestamp}`

          return yield* paginateRedactions(filter, {
            count: sql`SELECT count(*)::int AS total FROM work_redactions WHERE ${where}`,
            select: ({ orderBy, limit, offset }) =>
              sql`SELECT id,source_id,field,position,expires_at FROM work_redactions WHERE ${where} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
                Effect.flatMap(Schema.decodeUnknownEffect(RedactionRows)),
              ),
          })
        },
        Effect.mapError(cause => new WorkError({ cause })),
      ),
      list: Effect.fn('WorkReader.list')(
        function* (user, filter) {
          const { status, kind, priority, pathId, assignee } = filter
          const assigned = assignee === workAssigneeMe ? user : assignee
          let statusFilter = status ? sql`w.status=${status}` : sql`TRUE`

          if (status === workStatusActive) {
            statusFilter = sql`w.status IN ('open','in_progress')`
          }

          let assigneeFilter = assigned ? sql`w.assignee_id=${assigned}` : sql`TRUE`

          if (assigned === workAssigneeUnassigned) {
            assigneeFilter = sql`w.assignee_id IS NULL`
          }

          const where = sql.and([
            filter.sourceId
              ? sql`EXISTS(SELECT 1 FROM work_sources s WHERE s.item_id=w.id AND s.source_id=${filter.sourceId})`
              : sql`TRUE`,
            statusFilter,
            kind ? sql`w.kind=${kind}` : sql`TRUE`,
            priority ? sql`w.priority=${priority}` : sql`TRUE`,
            pathId
              ? sql`EXISTS(SELECT 1 FROM work_sources s WHERE s.item_id=w.id AND s.path_id=${pathId})`
              : sql`TRUE`,
            assigneeFilter,
          ])

          return yield* paginate(filter, {
            count: sql`SELECT count(*)::int AS total FROM work_items w WHERE ${where}`,
            select: ({ orderBy, limit, offset }) =>
              sql`${select} WHERE ${where} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
                Effect.flatMap(Schema.decodeUnknownEffect(WorkItemRows)),
              ),
          })
        },
        Effect.mapError(cause => new WorkError({ cause })),
      ),
    })
  }),
)
