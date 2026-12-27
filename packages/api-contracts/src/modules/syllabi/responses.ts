import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { ExternalUrl } from '@inzpro/domain/common/external-url'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { DocumentPageCount } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { PathScopeVersion } from '@inzpro/domain/modules/learning-content/path-scope'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  InterpretationVersion,
  KnowledgeDepth,
  SyllabusEditionId,
  SyllabusInterpretationId,
  SyllabusKind,
  SyllabusReadingProblem,
  SyllabusSeriesId,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { QualificationKindCode } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { QualificationScopeCode } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { SpecializationCode } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Schema } from 'effect'
import { OffsetPaginatedResponse } from '~api-contracts/utils/pagination.js'

import { SyllabusItemPayload, SyllabusTargetPayload } from './requests.js'

export const SyllabusSeries = Schema.Struct({
  id: SyllabusSeriesId,
  generalChamberId: GeneralChamberId,
  kind: SyllabusKind,
  name: Schema.NonEmptyString,
})

export type SyllabusSeries = typeof SyllabusSeries.Type

export const SyllabusOptions = Schema.Struct({
  series: Schema.Array(SyllabusSeries),
  chambers: Schema.Array(Schema.Struct({ id: GeneralChamberId, shortName: Schema.NonEmptyString })),
  sessions: Schema.Array(
    Schema.Struct({
      id: ExamSessionId,
      generalChamberId: GeneralChamberId,
      name: Schema.NonEmptyString,
      writtenAt: UtcIsoDateTime,
    }),
  ),
  paths: Schema.Array(
    Schema.Struct({
      id: QualificationPathId,
      generalChamberId: GeneralChamberId,
      name: Schema.NonEmptyString,
      specialization: SpecializationCode,
      kind: QualificationKindCode,
      scope: QualificationScopeCode,
    }),
  ),
})

export type SyllabusOptions = typeof SyllabusOptions.Type

export const SyllabusEdition = Schema.Struct({
  id: SyllabusEditionId,
  seriesId: SyllabusSeriesId,
  number: Schema.NonEmptyString,
  publishedOn: UtcIsoDateTime,
  stateDate: UtcIsoDateTime,
  previousEditionId: Schema.NullOr(SyllabusEditionId),
  sessionIds: Schema.Array(ExamSessionId),
})

export type SyllabusEdition = typeof SyllabusEdition.Type

export const SyllabusEditions = OffsetPaginatedResponse(SyllabusEdition)

export const syllabusBuildStatuses = ['queued', 'built', 'failed'] as const

export const SyllabusBuildStatus = Schema.Literals(syllabusBuildStatuses)

export type SyllabusBuildStatus = typeof SyllabusBuildStatus.Type

export const SyllabusItemDocument = Schema.Struct({
  id: ReferenceDocumentId,
  abbreviation: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
})

export const SyllabusListedItem = Schema.Struct({
  ...SyllabusItemPayload.fields,
  paths: Schema.Array(
    Schema.Struct({ pathId: QualificationPathId, depth: Schema.NullOr(KnowledgeDepth) }),
  ),
  document: Schema.NullOr(SyllabusItemDocument),
  build: Schema.NullOr(
    Schema.Struct({
      status: SyllabusBuildStatus,
      editionId: Schema.NullOr(DocumentEditionId),
    }),
  ),
})

export type SyllabusListedItem = typeof SyllabusListedItem.Type

export const SyllabusProposedItem = Schema.Struct({
  title: Schema.String,
  target: Schema.NullOr(SyllabusTargetPayload),
  document: Schema.NullOr(SyllabusItemDocument),
  paths: Schema.Array(
    Schema.Struct({ pathId: QualificationPathId, depth: Schema.NullOr(KnowledgeDepth) }),
  ),
  partialScope: Schema.NullOr(Schema.String),
  problems: Schema.Array(SyllabusReadingProblem),
})

export type SyllabusProposedItem = typeof SyllabusProposedItem.Type

export const SyllabusReading = Schema.Struct({
  stateDate: Schema.NullOr(UtcIsoDateTime),
  items: Schema.Array(SyllabusProposedItem),
})

export type SyllabusReading = typeof SyllabusReading.Type

export const SyllabusEditionDetails = Schema.Struct({
  edition: SyllabusEdition,
  series: SyllabusSeries,
  pdf: Schema.Struct({ url: ExternalUrl, pageCount: DocumentPageCount }),
  interpretation: Schema.NullOr(
    Schema.Struct({
      id: SyllabusInterpretationId,
      version: InterpretationVersion,
      items: Schema.Array(SyllabusListedItem),
    }),
  ),
})

export type SyllabusEditionDetails = typeof SyllabusEditionDetails.Type

export const CreatedSyllabusSeries = Schema.Struct({ id: SyllabusSeriesId })

export const CreatedSyllabusEdition = Schema.Struct({ id: SyllabusEditionId })

export const SavedInterpretation = Schema.Struct({
  id: SyllabusInterpretationId,
  version: InterpretationVersion,
})

export const LegalCitation = Schema.Struct({
  identifier: EliIdentifier,
  title: Schema.NonEmptyString,
  document: Schema.NullOr(SyllabusItemDocument),
})

export type LegalCitation = typeof LegalCitation.Type

export const ScopedPath = Schema.Struct({
  documents: Schema.Array(
    Schema.Struct({
      id: ReferenceDocumentId,
      abbreviation: Schema.NonEmptyString,
      title: Schema.NonEmptyString,
    }),
  ),
  versions: Schema.Array(
    Schema.Struct({
      version: PathScopeVersion,
      label: Schema.NonEmptyString,
      sessionIds: Schema.Array(ExamSessionId),
      documents: Schema.Array(
        Schema.Struct({
          documentId: ReferenceDocumentId,
          depth: Schema.NullOr(KnowledgeDepth),
          partialScope: Schema.NullOr(Schema.NonEmptyString),
        }),
      ),
    }),
  ),
})

export type ScopedPath = typeof ScopedPath.Type
