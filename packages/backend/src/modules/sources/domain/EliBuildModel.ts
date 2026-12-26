import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  EliArticleCount,
  EliArticleDesignation,
  EliStateDate,
  discoverEliAmendments,
  listedEliAmendments,
  EliBuildId,
  EliBuildWarningKind,
  EliAmendmentWarningReason,
  EliUnitCount,
  eliBuildFailed,
  eliBuildQueued,
  eliBuildSucceeded,
} from '@inzpro/domain/modules/learning-content/eli-build'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Effect, type Option, Schema } from 'effect'

import { DocumentSection } from './ReferenceDocumentModel.js'

export const EliAmendments = Schema.Union([
  Schema.Struct({
    mode: Schema.Literal(listedEliAmendments),
    stateDate: EliStateDate,
    provisions: Schema.NonEmptyArray(
      Schema.Struct({
        identifier: EliIdentifier,
        article: EliArticleDesignation,
      }),
    ),
  }),
  Schema.Struct({ mode: Schema.Literal(discoverEliAmendments), stateDate: EliStateDate }),
])

export type EliAmendments = typeof EliAmendments.Type

export const EliAmendmentChange = Schema.Struct({
  identifier: EliIdentifier,
  article: EliArticleDesignation,
  point: Schema.String,
  instruction: Schema.OptionFromOptionalKey(Schema.String),
  address: DocumentSectionAddress,
})

export type EliAmendmentChange = typeof EliAmendmentChange.Type

export const EliBuildWarning = Schema.Struct({
  resolutionAddress: Schema.OptionFromOptionalKey(DocumentSectionAddress),
  handled: Schema.Boolean.pipe(Schema.withDecodingDefaultKey(Effect.succeed(false))),
  kind: EliBuildWarningKind,
  instruction: Schema.optionalKey(Schema.String),
  reason: Schema.optionalKey(EliAmendmentWarningReason),
  address: Schema.OptionFromNullOr(DocumentSectionAddress),
})

export const EliComparison = Schema.Struct({
  previousEditionId: DocumentEditionId,
  added: Schema.Array(DocumentSectionAddress),
  changed: Schema.Array(DocumentSectionAddress),
  removed: Schema.Array(DocumentSectionAddress),
})

export const EliBuildSummary = Schema.Struct({
  stateDate: DateTimeUtc,
  unitCount: EliUnitCount,
  pdfArticleCount: Schema.OptionFromNullOr(EliArticleCount),
  comparison: Schema.OptionFromNullOr(EliComparison),
  amendmentBase: Schema.OptionFromOptionalKey(Schema.Array(DocumentSection)),
})

export type EliBuildSummary = typeof EliBuildSummary.Type

export const EliBuildReport = Schema.Struct({
  ...EliBuildSummary.fields,
  warnings: Schema.Array(EliBuildWarning),
  changes: Schema.Array(EliAmendmentChange),
})

export type EliBuildReport = typeof EliBuildReport.Type

export type EliBuild = {
  readonly id: EliBuildId
  readonly amendments: Option.Option<EliAmendments>
  readonly identifier: EliIdentifier
  readonly editionId: Option.Option<DocumentEditionId>
  readonly report: Option.Option<EliBuildReport>
}

export type EliBuildFailure = { readonly _tag: string }

export const eliBuildFailureReasons = [
  'EliUnavailable',
  'OfficialEliPdfUnavailable',
  'DuplicateEliSection',
  'SourceConflict',
  'InfrastructureError',
] as const

export const EliBuildFailureReason = Schema.Literals(eliBuildFailureReasons)

export type EliBuildFailureReason = typeof EliBuildFailureReason.Type

export const EliBuildPayload = Schema.Struct({ id: EliBuildId })

export const eliBuildMaxAttempts = 3

export const eliBuildQueueName = 'eli-base-text-builds'

type EliBuildIdentity = Pick<EliBuild, 'id' | 'identifier'>

export type EliBuildProgress = EliBuildIdentity &
  (
    | { readonly status: typeof eliBuildQueued }
    | { readonly status: typeof eliBuildFailed }
    | {
        readonly status: typeof eliBuildSucceeded
        readonly editionId: DocumentEditionId
        readonly report: EliBuildReport
      }
  )
