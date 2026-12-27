import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Schema } from 'effect'
import { SqlClient } from 'effect/sql'

const identity = <Id extends Schema.Constraint>(id: Id) => Schema.Tuple([Schema.Struct({ id })])

export const insertChamber = Effect.fnUntraced(function* (last: number) {
  const sql = yield* SqlClient.SqlClient

  const [{ id }] = yield* Schema.decodeUnknownEffect(identity(GeneralChamberId))(
    yield* sql`
      INSERT INTO general_chambers (code, name, short_name)
      VALUES (${`probe-${last}`}, ${'Probe chamber'}, ${'Probe'})
      RETURNING id
    `,
  )

  return id
})

export const insertSession = Effect.fnUntraced(function* (chamberId: GeneralChamberId) {
  const sql = yield* SqlClient.SqlClient

  const [{ id }] = yield* Schema.decodeUnknownEffect(identity(ExamSessionId))(
    yield* sql`
      INSERT INTO exam_sessions
        (general_chamber_id, name, written_at, is_confirmed, oral_planning_at, selection_closes_at, source_url, checked_at)
      VALUES (${chamberId}, ${'Probe session'}, now(), true, now(), now(), 'https://example.org', now())
      RETURNING id
    `,
  )

  return id
})

export const insertAuthor = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  const [{ id }] = yield* Schema.decodeUnknownEffect(identity(UserId))(
    yield* sql`
      INSERT INTO users (name, email)
      VALUES (${'Probe author'}, ${'syllabus-author@example.com'})
      RETURNING id
    `,
  )

  return id
})

export const findAnyPath = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  const [{ id }] = yield* Schema.decodeUnknownEffect(identity(QualificationPathId))(
    yield* sql`SELECT id FROM qualification_paths ORDER BY id LIMIT 1`,
  )

  return id
})

export const insertBuild = Effect.fnUntraced(function* (actorId: UserId) {
  const sql = yield* SqlClient.SqlClient

  const [{ id }] = yield* Schema.decodeUnknownEffect(identity(EliBuildId))(
    yield* sql`
      INSERT INTO eli_builds (identifier, actor_id)
      VALUES (${'DU/1901/9'}, ${actorId})
      RETURNING id
    `,
  )

  return id
})
