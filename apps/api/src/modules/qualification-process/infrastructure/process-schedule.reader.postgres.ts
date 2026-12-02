import { Effect, Layer, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { QualificationProcessReadError } from '~api/modules/qualification-process/application/errors.js'
import { ProcessScheduleReader } from '~api/modules/qualification-process/application/process-schedule.reader.js'
import {
  ProcessStage,
  PublishedStageDate,
} from '~api/modules/qualification-process/domain/process-stage.model.js'

export const ProcessScheduleReaderLive = Layer.effect(
  ProcessScheduleReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    return ProcessScheduleReader.of({
      schedule: Effect.fn('ProcessScheduleReader.schedule')(
        function* (generalChamberId, examSessionId, districtChamberId) {
          const district = Option.getOrNull(districtChamberId)

          const stages =
            yield* sql`SELECT id,code,name,phase,description,source_url,checked_at FROM process_stages WHERE general_chamber_id=${generalChamberId} AND published ORDER BY sort_order,id`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(ProcessStage))),
            )

          const dates =
            yield* sql`SELECT d.stage_id,d.district_chamber_id,d.starts_at,d.ends_at,d.is_confirmed,d.source_url,d.checked_at FROM process_stage_dates d JOIN process_stages s ON s.id=d.stage_id WHERE s.general_chamber_id=${generalChamberId} AND s.published AND d.exam_session_id=${examSessionId} AND (d.district_chamber_id IS NULL OR d.district_chamber_id=${district}) ORDER BY s.sort_order,d.id`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(PublishedStageDate))),
            )

          return { stages, dates }
        },
        Effect.catchTags({
          SqlError: cause => Effect.fail(new QualificationProcessReadError({ cause })),
          SchemaError: cause => Effect.fail(new QualificationProcessReadError({ cause })),
        }),
      ),
    })
  }),
)
