import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  EliArticleCount,
  EliBuildId,
  EliBuildWarningKind,
  EliUnitCount,
  eliBuildFailed,
  eliBuildQueued,
  eliBuildSucceeded,
} from '@inzpro/domain/modules/learning-content/eli-build'
import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { type Option, Schema } from 'effect'

export const EliBuildWarning = Schema.Struct({
  kind: EliBuildWarningKind,
  address: Schema.OptionFromNullOr(DocumentSectionAddress),
})

export const EliComparison = Schema.Struct({
  previousEditionId: DocumentEditionId,
  added: Schema.Array(DocumentSectionAddress),
  changed: Schema.Array(DocumentSectionAddress),
  removed: Schema.Array(DocumentSectionAddress),
})

export const EliBuildReport = Schema.Struct({
  stateDate: DateTimeUtc,
  unitCount: EliUnitCount,
  pdfArticleCount: Schema.OptionFromNullOr(EliArticleCount),
  warnings: Schema.Array(EliBuildWarning),
  comparison: Schema.OptionFromNullOr(EliComparison),
})

export type EliBuildReport = typeof EliBuildReport.Type

export type EliBuild = {
  readonly id: EliBuildId
  readonly identifier: EliIdentifier
  readonly editionId: Option.Option<DocumentEditionId>
  readonly report: Option.Option<EliBuildReport>
}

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
