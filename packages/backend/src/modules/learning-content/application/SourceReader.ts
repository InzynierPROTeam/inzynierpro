import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import type {
  DocumentEditionId,
  DocumentPageCount,
} from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import type { EliBuildWarningKind } from '@inzpro/domain/modules/learning-content/eli-build'
import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import type {
  ReferenceDocumentId,
  ReferenceDocumentCode,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type { OffsetPage, OffsetPageRequest } from '~backend/database/OffsetPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { EliBuildReport } from '../domain/EliBuildModel.js'
import type { PdfAsset } from '../domain/LearningContentModel.js'
import type { EditionRelocation } from '../domain/SourceModel.js'
import type { EditionOfficialFile, SourceEdition } from '../domain/SourceModel.js'
import type { SourceDocument } from '../domain/SourceModel.js'

export class SourceReader extends Context.Service<
  SourceReader,
  {
    readonly hasRelocation: (
      id: DocumentEditionId,
      fromAddress: EditionRelocation['fromAddress'],
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly relocations: (
      id: DocumentEditionId,
      request: OffsetPageRequest<never>,
    ) => Effect.Effect<OffsetPage<EditionRelocation>, InfrastructureError>
    readonly recordedRelocations: (
      fromEditionId: DocumentEditionId,
      toEditionId: DocumentEditionId,
    ) => Effect.Effect<ReadonlyArray<EditionRelocation>, InfrastructureError>
    readonly comparisonRelocations: (
      id: DocumentEditionId,
    ) => Effect.Effect<ReadonlyArray<EditionRelocation>, InfrastructureError>
    readonly firstEditionBuild: (
      id: DocumentEditionId,
    ) => Effect.Effect<Option.Option<EliBuildId>, InfrastructureError>
    readonly warningReport: (
      id: DocumentEditionId,
      buildId: EliBuildId,
    ) => Effect.Effect<Option.Option<EliBuildReport>, InfrastructureError>
    readonly warningReports: (
      id: DocumentEditionId,
      after: Option.Option<EliBuildId>,
    ) => Effect.Effect<
      ReadonlyArray<{ readonly id: EliBuildId; readonly report: Option.Option<EliBuildReport> }>,
      InfrastructureError
    >
    readonly byEliIdentifier: (
      identifier: EliIdentifier,
    ) => Effect.Effect<Option.Option<SourceDocument>, InfrastructureError>
    readonly officialFiles: (
      editionId: DocumentEditionId,
    ) => Effect.Effect<
      ReadonlyArray<EditionOfficialFile & { readonly pageCount: DocumentPageCount }>,
      InfrastructureError
    >
    readonly hasOfficialFiles: (
      editionId: DocumentEditionId,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly hasBuildWarning: (
      editionId: DocumentEditionId,
      kind: Option.Option<typeof EliBuildWarningKind.Type>,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly matchingBaseEdition: (
      documentId: ReferenceDocumentId,
      identifier: EliIdentifier,
      stateDate: DateTime.Utc,
      provisions: ReadonlyArray<string>,
    ) => Effect.Effect<Option.Option<{ readonly id: DocumentEditionId }>, InfrastructureError>
    readonly previousStructuredEdition: (
      documentId: ReferenceDocumentId,
      effectiveFrom: DateTime.Utc,
      exclude: Option.Option<DocumentEditionId>,
    ) => Effect.Effect<Option.Option<{ readonly id: DocumentEditionId }>, InfrastructureError>
    readonly hasSections: (id: DocumentEditionId) => Effect.Effect<boolean, InfrastructureError>
    readonly editions: (
      documentId: ReferenceDocumentId,
      request: OffsetPageRequest<never>,
    ) => Effect.Effect<OffsetPage<SourceEdition>, InfrastructureError>
    readonly edition: (
      id: DocumentEditionId,
    ) => Effect.Effect<Option.Option<SourceEdition>, InfrastructureError>
    readonly pdf: (
      id: ContentAssetId,
    ) => Effect.Effect<Option.Option<typeof PdfAsset.Type>, InfrastructureError>
    readonly list: (
      request: OffsetPageRequest<never>,
    ) => Effect.Effect<OffsetPage<SourceDocument>, InfrastructureError>
    readonly find: (
      id: ReferenceDocumentId,
    ) => Effect.Effect<Option.Option<SourceDocument>, InfrastructureError>
    readonly byCode: (
      code: ReferenceDocumentCode,
    ) => Effect.Effect<Option.Option<SourceDocument>, InfrastructureError>
  }
>()('api/modules/learning-content/SourceReader') {}
