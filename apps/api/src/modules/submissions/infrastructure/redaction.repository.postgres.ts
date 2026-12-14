import { Uuid } from '@inzpro/domain/common/id'
import {
  redactedSubmissionText,
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import {
  RedactionField,
  WorkSource,
  redactionFieldComment,
  redactionFieldText,
} from '@inzpro/domain/modules/work-items/work-item'
import { DateTime, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'

import { SubmissionsWriteError } from '../application/errors.js'
import { RedactionRepository, type Field } from '../application/redaction.repository.js'

const Original = Schema.Struct({ original: Schema.String })

const Stored = Schema.Struct({
  ...Original.fields,
  sourceId: Uuid,
  type: WorkSource,
  position: Schema.Int,
  field: RedactionField,
})

const mapError = Effect.mapError(
  (cause: SubmissionsWriteError['cause']) => new SubmissionsWriteError({ cause }),
)

export const RedactionRepositoryLive = Layer.effect(
  RedactionRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const location = (type: WorkSource, { position, field }: Field) => {
      if (type === questionReportSubmission && position === 0 && field === redactionFieldComment) {
        return sql`question_reports`
      }

      if (type === appReportSubmission && position === 0 && field === redactionFieldText) {
        return sql`app_reports`
      }

      if (
        type === recalledQuestionSetSubmission &&
        position > 0 &&
        field !== redactionFieldComment
      ) {
        return sql`recalled_questions`
      }

      return undefined
    }

    const predicate = ({ position, sourceId }: Field) =>
      position === 0
        ? sql`id=${sourceId}`
        : sql`recalled_question_set_id=${sourceId} AND position=${position}`

    return RedactionRepository.of({
      redact: Effect.fn('RedactionRepository.redact')(function* (
        actor,
        item,
        source,
        input,
        expiry,
      ) {
        const table = location(source.type, input)

        if (!table) {
          return Option.none()
        }

        const { sourceId, position, field } = input
        const column = sql(field)
        const where = predicate(input)

        const [row] = yield* sql`SELECT ${column} AS original
 FROM ${table}
 WHERE ${where} AND ${column} IS NOT NULL AND ${column}<>${redactedSubmissionText}
 LIMIT 1 FOR UPDATE`.pipe(Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(Original))))

        if (!row) {
          return Option.none()
        }

        const expiresAt = DateTime.formatIso(expiry)

        const [{ id }] =
          yield* sql`INSERT INTO work_redactions(item_id,type,source_id,position,field,original,actor_id,expires_at)
 VALUES(${item},${source.type},${sourceId},${position},${field},${row.original},${actor},${expiresAt})
 RETURNING id`.pipe(
            Effect.flatMap(Schema.decodeUnknownEffect(Schema.Tuple([Schema.Struct({ id: Uuid })]))),
          )

        yield* sql`UPDATE ${table} SET ${column}=${redactedSubmissionText} WHERE ${where}`

        return Option.some(id)
      }, mapError),

      transferAll: Effect.fn('RedactionRepository.transferAll')((from, to) =>
        sql`UPDATE work_redactions SET item_id=${to} WHERE item_id=${from}`.pipe(
          Effect.asVoid,
          mapError,
        ),
      ),
      transfer: Effect.fn('RedactionRepository.transfer')((from, to, source) =>
        sql`UPDATE work_redactions SET item_id=${to} WHERE item_id=${from} AND source_id=${source.id} AND type=${source.type}`.pipe(
          Effect.asVoid,
          mapError,
        ),
      ),
      restore: Effect.fn('RedactionRepository.restore')(function* (item, id, now) {
        const timestamp = DateTime.formatIso(now)

        const [row] = yield* sql`DELETE
 FROM work_redactions
 WHERE id=${id} AND item_id=${item} AND expires_at>${timestamp}
 RETURNING source_id,position,field,original,type`.pipe(
          Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(Stored))),
        )

        if (!row) {
          return Option.none()
        }

        const table = location(row.type, row)

        if (!table) {
          return Option.none()
        }

        const column = sql(row.field)
        const where = predicate(row)

        const restored =
          yield* sql`UPDATE ${table} SET ${column}=${row.original} WHERE ${where} AND ${column}=${redactedSubmissionText} RETURNING 1`

        return restored.length
          ? Option.some({ field: row.field, position: row.position, sourceId: row.sourceId })
          : Option.none()
      }, mapError),
      purge: Effect.fn('RedactionRepository.purge')((id, now) => {
        const timestamp = DateTime.formatIso(now)

        return sql`DELETE FROM work_redactions WHERE id=${id} AND expires_at<=${timestamp}`.pipe(
          Effect.asVoid,
          mapError,
        )
      }),
    })
  }),
)
