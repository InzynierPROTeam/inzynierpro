import { Context, type Effect } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { EliAmendingArticle } from '../../domain/eli-import/EliAmendmentRules.js'
import type { EliPdfInspection } from '../../domain/eli-import/EliDocumentModel.js'
import type { EliMetadata } from '../../domain/eli-import/EliPublication.js'
import type { DocumentSection } from '../../domain/ReferenceDocumentModel.js'

export class EliDocumentClient extends Context.Service<
  EliDocumentClient,
  {
    readonly amendments: (
      html: string,
      acceptedIdentifiers: ReadonlyArray<string>,
      documentTitle: string,
      articles: ReadonlyArray<string> | undefined,
    ) => Effect.Effect<ReadonlyArray<EliAmendingArticle>, InfrastructureError>
    readonly sections: (
      html: string,
      source: Pick<EliMetadata, 'textKind' | 'stateDate'>,
    ) => Effect.Effect<ReadonlyArray<DocumentSection>, InfrastructureError>
    readonly inspectPdf: (
      body: Uint8Array,
      source: Pick<EliMetadata, 'textKind' | 'hasHtml'>,
    ) => Effect.Effect<EliPdfInspection, InfrastructureError>
  }
>()('backend/sources/EliDocumentClient') {}
