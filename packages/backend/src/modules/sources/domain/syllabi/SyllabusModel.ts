import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  EliArticleDesignation,
  EliBuildId,
} from '@inzpro/domain/modules/learning-content/eli-build'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  actSyllabusItem,
  byDateAmendmentMode,
  documentSyllabusItem,
  type InterpretationVersion,
  type KnowledgeDepth,
  listedAmendmentMode,
  noAmendmentMode,
  type SyllabusEditionId,
  type SyllabusInterpretationId,
  type SyllabusKind,
  type SyllabusSeriesId,
} from '@inzpro/domain/modules/learning-content/syllabus'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { type DateTime, type Option, Schema } from 'effect'

export const SyllabusAmendments = Schema.Union([
  Schema.Struct({
    mode: Schema.Literal(listedAmendmentMode),
    provisions: Schema.NonEmptyArray(
      Schema.Struct({ identifier: EliIdentifier, article: EliArticleDesignation }),
    ),
  }),
  Schema.Struct({ mode: Schema.Literal(byDateAmendmentMode) }),
  Schema.Struct({ mode: Schema.Literal(noAmendmentMode) }),
])

export type SyllabusAmendments = typeof SyllabusAmendments.Type

export const SyllabusActRequest = Schema.Struct({
  kind: Schema.Literal(actSyllabusItem),
  identifier: EliIdentifier,
  amendments: SyllabusAmendments,
})

export const SyllabusDocumentTarget = Schema.Struct({
  kind: Schema.Literal(documentSyllabusItem),
  documentId: ReferenceDocumentId,
})

export const SyllabusTarget = Schema.Union([
  Schema.Struct({ ...SyllabusActRequest.fields, buildId: EliBuildId }),
  SyllabusDocumentTarget,
])

export type SyllabusTarget = typeof SyllabusTarget.Type

export type RequestedSyllabusTarget =
  | typeof SyllabusActRequest.Type
  | typeof SyllabusDocumentTarget.Type

export type SyllabusItemPath = {
  readonly pathId: QualificationPathId
  readonly depth: Option.Option<KnowledgeDepth>
}

type ItemDetails = {
  readonly title: string
  readonly paths: ReadonlyArray<SyllabusItemPath>
  readonly partialScope: Option.Option<string>
  readonly coveredUnits: ReadonlyArray<DocumentSectionAddress>
}

export type RequestedSyllabusItem = ItemDetails & { readonly target: RequestedSyllabusTarget }

export type SyllabusItem = ItemDetails & { readonly target: SyllabusTarget }

export type SyllabusSeries = {
  readonly id: SyllabusSeriesId
  readonly generalChamberId: GeneralChamberId
  readonly kind: SyllabusKind
  readonly name: string
}

export type SyllabusEditionDetails = {
  readonly seriesId: SyllabusSeriesId
  readonly number: string
  readonly publishedOn: DateTime.Utc
  readonly stateDate: DateTime.Utc
  readonly pdfAssetId: ContentAssetId
  readonly sessionIds: ReadonlyArray<ExamSessionId>
}

export type SyllabusEdition = SyllabusEditionDetails & {
  readonly id: SyllabusEditionId
  readonly previousEditionId: Option.Option<SyllabusEditionId>
}

export type SyllabusInterpretation = {
  readonly id: SyllabusInterpretationId
  readonly version: InterpretationVersion
  readonly savedAt: DateTime.Utc
  readonly items: ReadonlyArray<SyllabusItem>
}
