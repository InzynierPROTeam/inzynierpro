import { Uuid } from '@inzpro/domain/common/id'
import { WorkItemId, WorkStatus } from '@inzpro/domain/modules/work-items/work-item'
import { Array as Arr, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { SubmissionsWriteError } from '~api/modules/submissions/application/errors.js'

import { IntakeRepository } from '../application/intake.repository.js'

const writeError = Effect.mapError(
  (cause: SubmissionsWriteError['cause']) => new SubmissionsWriteError({ cause }),
)

export const IntakeRepositoryLive = Layer.effect(
  IntakeRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    return IntakeRepository.of({
      identity: Effect.fn('IntakeRepository.identity')(function* ({ kind, revisionId }) {
        const [{ id }] =
          yield* sql`SELECT question_id AS id FROM editorial_revisions WHERE type=${kind} AND revision_id=${revisionId} LIMIT 1`.pipe(
            Effect.flatMap(Schema.decodeUnknownEffect(Schema.Tuple([Schema.Struct({ id: Uuid })]))),
          )

        return { type: kind, id }
      }, writeError),
      lockIdentity: Effect.fn('IntakeRepository.lockIdentity')(({ id }) =>
        sql`SELECT pg_advisory_xact_lock(hashtextextended(${id},0))`.pipe(
          Effect.asVoid,
          writeError,
        ),
      ),
      latest: Effect.fn('IntakeRepository.latest')(({ id, type }) =>
        sql`SELECT w.id,w.status FROM work_items w JOIN work_targets t ON w.id=t.item_id
 WHERE t.type=${type} AND t.target_id=${id} AND w.kind='question_issue'
 ORDER BY (w.status IN ('open','in_progress')) DESC,w.id DESC LIMIT 1 FOR UPDATE OF w`.pipe(
          Effect.flatMap(
            Schema.decodeUnknownEffect(
              Schema.Array(Schema.Struct({ id: WorkItemId, status: WorkStatus })),
            ),
          ),
          Effect.map(Arr.head),
          writeError,
        ),
      ),
      create: Effect.fn('IntakeRepository.create')(function* ({ kind, priority }, prior) {
        const predecessor = Option.getOrNull(prior)

        const [item] =
          yield* sql`INSERT INTO work_items(kind,priority,previous_id) VALUES(${kind},${priority},${predecessor}) RETURNING id`.pipe(
            Effect.flatMap(
              Schema.decodeUnknownEffect(Schema.Tuple([Schema.Struct({ id: WorkItemId })])),
            ),
          )

        return item.id
      }, writeError),
      target: Effect.fn('IntakeRepository.target')((item, { type, id }) =>
        sql`INSERT INTO work_targets VALUES(${item},${type},${id})`.pipe(Effect.asVoid, writeError),
      ),
      attach: Effect.fn('IntakeRepository.attach')(function* (item, source, author, path) {
        const pathId = Option.getOrNull(path)
        yield* sql`UPDATE work_items SET updated_at=now() WHERE id=${item}`
        yield* sql`INSERT INTO work_sources(item_id,type,source_id,path_id) VALUES(${item},${source.type},${source.id},${pathId})`
        yield* sql`INSERT INTO work_events(item_id,actor_id,kind,source_id,value)
 VALUES(${item},${author},'attached',${source.id},${source.type})`
      }, writeError),
    })
  }),
)
