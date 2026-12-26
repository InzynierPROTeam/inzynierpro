import type { OffsetPage } from '@inzpro/domain/common/pagination'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  SyllabusEditionId,
  SyllabusInterpretationId,
  SyllabusSeriesId,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  SyllabusEdition,
  SyllabusInterpretation,
  SyllabusSeries,
} from '../../domain/syllabi/SyllabusModel.js'
import type { SyllabusReading } from '../../domain/syllabi/SyllabusReviewRules.js'

export type BuildOutcome = {
  readonly buildId: EliBuildId
  readonly failed: boolean
  readonly editionId: Option.Option<DocumentEditionId>
  readonly documentId: Option.Option<ReferenceDocumentId>
}

export class SyllabusReader extends Context.Service<
  SyllabusReader,
  {
    readonly series: Effect.Effect<ReadonlyArray<SyllabusSeries>, InfrastructureError>
    readonly findSeries: (
      id: SyllabusSeriesId,
    ) => Effect.Effect<Option.Option<SyllabusSeries>, InfrastructureError>
    readonly editions: (
      seriesId: Option.Option<SyllabusSeriesId>,
      request: OffsetPageRequest<never>,
    ) => Effect.Effect<OffsetPage<SyllabusEdition>, InfrastructureError>
    readonly findEdition: (
      id: SyllabusEditionId,
    ) => Effect.Effect<Option.Option<SyllabusEdition>, InfrastructureError>
    readonly latestEditionUntil: (
      seriesId: SyllabusSeriesId,
      publishedOn: DateTime.Utc,
    ) => Effect.Effect<Option.Option<SyllabusEditionId>, InfrastructureError>
    readonly latestInterpretation: (
      editionId: SyllabusEditionId,
    ) => Effect.Effect<Option.Option<SyllabusInterpretation>, InfrastructureError>
    readonly latestConfirmedInterpretation: (
      seriesId: SyllabusSeriesId,
      excluded: SyllabusInterpretationId,
    ) => Effect.Effect<Option.Option<SyllabusInterpretation>, InfrastructureError>
    readonly reading: (
      editionId: SyllabusEditionId,
    ) => Effect.Effect<Option.Option<SyllabusReading>, InfrastructureError>
    readonly confirmedAt: (
      interpretationId: SyllabusInterpretationId,
    ) => Effect.Effect<Option.Option<DateTime.Utc>, InfrastructureError>
    readonly buildOutcomes: (
      buildIds: ReadonlyArray<EliBuildId>,
    ) => Effect.Effect<ReadonlyArray<BuildOutcome>, InfrastructureError>
  }
>()('backend/sources/SyllabusReader') {}
