import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { EliArticleDesignation } from '@inzpro/domain/modules/learning-content/eli-build'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  actSyllabusItem,
  byDateAmendmentMode,
  documentSyllabusItem,
  KnowledgeDepth,
  listedAmendmentMode,
  maxSyllabusItems,
  maxSyllabusNameLength,
  maxSyllabusNumberLength,
  maxSyllabusTitleLength,
  noAmendmentMode,
  SyllabusEditionId,
  SyllabusKind,
  SyllabusSeriesId,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { OffsetPagination } from '~api-contracts/utils/pagination.js'

const text = (maxLength: number) =>
  Schema.NonEmptyString.check(Schema.isTrimmed(), Schema.isMaxLength(maxLength))

export const SyllabusEditionParams = Schema.Struct({ editionId: SyllabusEditionId })

export const SyllabusEditionsQuery = Schema.Struct({
  ...OffsetPagination.fields,
  seriesId: Schema.optional(SyllabusSeriesId),
})

export const ScopedPathParams = Schema.Struct({ pathId: QualificationPathId })

export const PathDocumentOrderPayload = Schema.Struct({
  documentIds: Schema.NonEmptyArray(ReferenceDocumentId).check(
    Schema.isMaxLength(maxSyllabusItems),
  ),
})

export const CitationQuery = Schema.Struct({ citation: text(maxSyllabusTitleLength) })

export const SyllabusSeriesPayload = Schema.Struct({
  generalChamberId: GeneralChamberId,
  kind: SyllabusKind,
  name: text(maxSyllabusNameLength),
})

export const SyllabusEditionPayload = Schema.Struct({
  seriesId: SyllabusSeriesId,
  number: text(maxSyllabusNumberLength),
  publishedOn: UtcIsoDateTime,
  stateDate: UtcIsoDateTime,
  sessionIds: Schema.NonEmptyArray(ExamSessionId),
  pdfAssetId: ContentAssetId,
})

export const SyllabusAmendmentsPayload = Schema.Union([
  Schema.Struct({
    mode: Schema.Literal(listedAmendmentMode),
    provisions: Schema.NonEmptyArray(
      Schema.Struct({ identifier: EliIdentifier, article: EliArticleDesignation }),
    ),
  }),
  Schema.Struct({ mode: Schema.Literal(byDateAmendmentMode) }),
  Schema.Struct({ mode: Schema.Literal(noAmendmentMode) }),
])

export const SyllabusTargetPayload = Schema.Union([
  Schema.Struct({
    kind: Schema.Literal(actSyllabusItem),
    identifier: EliIdentifier,
    amendments: SyllabusAmendmentsPayload,
  }),
  Schema.Struct({
    kind: Schema.Literal(documentSyllabusItem),
    documentId: ReferenceDocumentId,
  }),
])

export const SyllabusItemPayload = Schema.Struct({
  title: text(maxSyllabusTitleLength),
  target: SyllabusTargetPayload,
  paths: Schema.NonEmptyArray(
    Schema.Struct({ pathId: QualificationPathId, depth: Schema.NullOr(KnowledgeDepth) }),
  ),
  partialScope: Schema.NullOr(text(maxSyllabusTitleLength)),
  coveredUnits: Schema.Array(DocumentSectionAddress),
})

export type SyllabusItemPayload = typeof SyllabusItemPayload.Type

export const SyllabusInterpretationPayload = Schema.Struct({
  items: Schema.Array(SyllabusItemPayload).check(Schema.isMaxLength(maxSyllabusItems)),
})
