import type { OffsetPage } from '@inzpro/domain/common/pagination'
import type {
  DocumentEditionId,
  DocumentPageCount,
} from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import type {
  ReferenceDocumentCode,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  EditionOfficialFile,
  EditionPosition,
  EditionRelocation,
  RecordedEdition,
  SourceDocument,
  SourceEdition,
} from '../../domain/SourceModel.js'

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
    readonly relocationsBetween: (
      documentId: ReferenceDocumentId,
      older: EditionPosition,
      newer: EditionPosition,
    ) => Effect.Effect<ReadonlyArray<RecordedEdition>, InfrastructureError>
    readonly editionRelocations: (
      id: DocumentEditionId,
    ) => Effect.Effect<ReadonlyArray<EditionRelocation>, InfrastructureError>
    readonly relocationSources: (
      id: DocumentEditionId,
    ) => Effect.Effect<ReadonlyArray<EditionRelocation['fromAddress']>, InfrastructureError>
    readonly comparisonRelocations: (
      id: DocumentEditionId,
    ) => Effect.Effect<ReadonlyArray<EditionRelocation>, InfrastructureError>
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
    readonly previousPublishedStructuredEdition: (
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
    readonly list: (
      request: OffsetPageRequest<never>,
      search: Option.Option<string>,
    ) => Effect.Effect<OffsetPage<SourceDocument>, InfrastructureError>
    readonly find: (
      id: ReferenceDocumentId,
    ) => Effect.Effect<Option.Option<SourceDocument>, InfrastructureError>
    readonly byCode: (
      code: ReferenceDocumentCode,
    ) => Effect.Effect<Option.Option<SourceDocument>, InfrastructureError>
  }
>()('backend/sources/SourceReader') {}
