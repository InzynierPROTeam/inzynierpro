import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type {
  ReferenceDocumentId,
  ReferenceDocumentCode,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { Context, type Effect, type Option } from 'effect'
import type { OffsetPage, OffsetPageRequest } from '~api/lib/offset-pagination.js'

import type { PdfAsset } from '../domain/learning-content.model.js'
import type { SourceEdition } from '../domain/source.model.js'
import type { SourceDocument } from '../domain/source.model.js'
import type { LearningContentReadError } from './errors.js'

export class SourceReader extends Context.Service<
  SourceReader,
  {
    readonly hasSections: (
      id: DocumentEditionId,
    ) => Effect.Effect<boolean, LearningContentReadError>
    readonly editions: (
      documentId: ReferenceDocumentId,
      request: OffsetPageRequest<never>,
    ) => Effect.Effect<OffsetPage<SourceEdition>, LearningContentReadError>
    readonly edition: (
      id: DocumentEditionId,
    ) => Effect.Effect<Option.Option<SourceEdition>, LearningContentReadError>
    readonly pdf: (
      id: ContentAssetId,
    ) => Effect.Effect<Option.Option<typeof PdfAsset.Type>, LearningContentReadError>
    readonly list: (
      request: OffsetPageRequest<never>,
    ) => Effect.Effect<OffsetPage<SourceDocument>, LearningContentReadError>
    readonly find: (
      id: ReferenceDocumentId,
    ) => Effect.Effect<Option.Option<SourceDocument>, LearningContentReadError>
    readonly byCode: (
      code: ReferenceDocumentCode,
    ) => Effect.Effect<Option.Option<SourceDocument>, LearningContentReadError>
  }
>()('api/modules/learning-content/SourceReader') {}
