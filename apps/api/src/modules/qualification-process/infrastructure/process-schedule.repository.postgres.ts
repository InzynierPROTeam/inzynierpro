import { DateTime, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { QualificationProcessWriteError } from '~api/modules/qualification-process/application/errors.js'
import { ProcessScheduleRepository } from '~api/modules/qualification-process/application/process-schedule.repository.js'

export const ProcessScheduleRepositoryLive = Layer.effect(
  ProcessScheduleRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    return ProcessScheduleRepository.of({
      createStage: Effect.fn('ProcessScheduleRepository.createStage')(
        function* (stage) {
          const description = JSON.stringify(stage.description)
          const checkedAt = DateTime.formatIso(stage.checkedAt)
          yield* sql`INSERT INTO process_stages (id,general_chamber_id,code,name,description,phase,sort_order,published,source_url,checked_at) VALUES (${stage.id},${stage.generalChamberId},${stage.code},${stage.name},${description}::jsonb,${stage.phase},${stage.sortOrder},${stage.published},${stage.sourceUrl},${checkedAt})`
        },
        Effect.mapError(cause => new QualificationProcessWriteError({ cause })),
      ),
      createStageDate: Effect.fn('ProcessScheduleRepository.createStageDate')(
        function* (date) {
          const districtChamberId = Option.getOrNull(date.districtChamberId)
          const startsAt = DateTime.formatIso(date.startsAt)
          const endsAt = Option.getOrNull(Option.map(date.endsAt, DateTime.formatIso))
          const checkedAt = DateTime.formatIso(date.checkedAt)
          yield* sql`INSERT INTO process_stage_dates (id,stage_id,exam_session_id,district_chamber_id,starts_at,ends_at,is_confirmed,source_url,checked_at) VALUES (${date.id},${date.stageId},${date.examSessionId},${districtChamberId},${startsAt},${endsAt},${date.isConfirmed},${date.sourceUrl},${checkedAt})`
        },
        Effect.mapError(cause => new QualificationProcessWriteError({ cause })),
      ),
    })
  }),
)
