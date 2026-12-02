import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserQualificationChecklistId } from '@inzpro/domain/modules/qualification-process/checklist'
import { Array as Arr, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { makeCursorPaginator, mapCursorPage } from '~api/lib/cursor-pagination.js'
import { QualificationProcessReadError } from '~api/modules/qualification-process/application/errors.js'
import { QualificationChecklistReader } from '~api/modules/qualification-process/application/qualification-checklist.reader.js'
import {
  type ArchivedChecklistHeader,
  ChecklistHeader,
  ChecklistItem,
  ChecklistSequence,
  ChecklistTick,
} from '~api/modules/qualification-process/domain/checklist.model.js'

const ArchivedChecklistRow = Schema.Struct({
  id: UserQualificationChecklistId,
  sequence: ChecklistSequence,
  examSessionId: ExamSessionId,
  createdAt: DateTimeUtc,
  sessionName: Schema.NonEmptyString,
  writtenAt: DateTimeUtc,
  sessionIsConfirmed: Schema.Boolean,
})

const archivedChecklistFromRow = (
  row: typeof ArchivedChecklistRow.Type,
): ArchivedChecklistHeader => ({
  id: row.id,
  sequence: row.sequence,
  examSessionId: row.examSessionId,
  createdAt: row.createdAt,
  examSession: {
    id: row.examSessionId,
    name: row.sessionName,
    writtenAt: row.writtenAt,
    isConfirmed: row.sessionIsConfirmed,
  },
})

export const QualificationChecklistReaderLive = Layer.effect(
  QualificationChecklistReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const archivedPage = makeCursorPaginator(sql, Schema.Struct({ sequence: ChecklistSequence }), [
      ['sequence', sql`c.sequence`, 'desc'],
    ])

    return QualificationChecklistReader.of({
      latestChecklist: Effect.fn('QualificationChecklistReader.latestChecklist')(
        function* (userId, pathId) {
          const rows =
            yield* sql`SELECT id,sequence,exam_session_id,created_at FROM user_qualification_checklists WHERE user_id=${userId} AND qualification_path_id=${pathId} ORDER BY sequence DESC LIMIT 1`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(ChecklistHeader))),
            )

          return Arr.head(rows)
        },
        Effect.catchTags({
          SqlError: cause => Effect.fail(new QualificationProcessReadError({ cause })),
          SchemaError: cause => Effect.fail(new QualificationProcessReadError({ cause })),
        }),
      ),
      items: Effect.fn('QualificationChecklistReader.items')(
        function* (generalChamberId) {
          return yield* sql`SELECT id,text,stage_id,carries_over FROM checklist_items WHERE general_chamber_id=${generalChamberId} ORDER BY sort_order,id`.pipe(
            Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(ChecklistItem))),
          )
        },
        Effect.catchTags({
          SqlError: cause => Effect.fail(new QualificationProcessReadError({ cause })),
          SchemaError: cause => Effect.fail(new QualificationProcessReadError({ cause })),
        }),
      ),
      ticks: Effect.fn('QualificationChecklistReader.ticks')(
        function* (checklistIds) {
          if (checklistIds.length === 0) {
            return []
          }

          const rows =
            yield* sql`SELECT checklist_id,item_id,ticked_at FROM (SELECT DISTINCT ON (checklist_id,item_id) checklist_id,item_id,is_ticked,changed_at AS ticked_at FROM user_qualification_checklist_marks WHERE checklist_id IN ${sql.in(checklistIds)} ORDER BY checklist_id,item_id,id DESC) latest WHERE is_ticked`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(ChecklistTick))),
            )

          return rows
        },
        Effect.catchTags({
          SqlError: cause => Effect.fail(new QualificationProcessReadError({ cause })),
          SchemaError: cause => Effect.fail(new QualificationProcessReadError({ cause })),
        }),
      ),
      archivedChecklists: Effect.fn('QualificationChecklistReader.archivedChecklists')(
        function* (userId, pathId, current, req) {
          const currentId = Option.getOrNull(current)

          const page = yield* archivedPage(
            req,
            window =>
              sql`SELECT c.id,c.sequence,c.exam_session_id,c.created_at,e.name AS session_name,e.written_at,e.is_confirmed AS session_is_confirmed FROM user_qualification_checklists c JOIN exam_sessions e ON e.id=c.exam_session_id WHERE c.user_id=${userId} AND c.qualification_path_id=${pathId} AND c.id IS DISTINCT FROM ${currentId}::uuid AND ${window.after} ORDER BY ${window.orderBy} LIMIT ${window.limit}`.pipe(
                Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(ArchivedChecklistRow))),
              ),
            row => ({ sequence: row.sequence }),
          )

          return mapCursorPage(page, archivedChecklistFromRow)
        },
        Effect.catchTags({
          SqlError: cause => Effect.fail(new QualificationProcessReadError({ cause })),
          SchemaError: cause => Effect.fail(new QualificationProcessReadError({ cause })),
        }),
      ),
    })
  }),
)
