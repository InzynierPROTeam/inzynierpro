import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  InterpretationVersion,
  SyllabusEditionId,
  SyllabusInterpretationId,
  SyllabusSeriesId,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  SyllabusEdition,
  SyllabusItem,
  SyllabusSeries,
} from '../../domain/syllabi/SyllabusModel.js'

export class SyllabusRepository extends Context.Service<
  SyllabusRepository,
  {
    readonly createSeries: (
      series: Omit<SyllabusSeries, 'id'>,
    ) => Effect.Effect<Option.Option<{ readonly id: SyllabusSeriesId }>, InfrastructureError>
    readonly createEdition: (
      edition: Omit<SyllabusEdition, 'id'>,
    ) => Effect.Effect<Option.Option<{ readonly id: SyllabusEditionId }>, InfrastructureError>
    readonly recordReading: (
      editionId: SyllabusEditionId,
      unreadableRows: number,
    ) => Effect.Effect<void, InfrastructureError>
    readonly confirm: (
      interpretationId: SyllabusInterpretationId,
      actorId: UserId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly lockEdition: (id: SyllabusEditionId) => Effect.Effect<boolean, InfrastructureError>
    readonly addInterpretation: (interpretation: {
      readonly editionId: SyllabusEditionId
      readonly authorId: UserId
      readonly version: InterpretationVersion
      readonly items: ReadonlyArray<SyllabusItem>
    }) => Effect.Effect<{ readonly id: SyllabusInterpretationId }, InfrastructureError>
  }
>()('backend/sources/SyllabusRepository') {}
