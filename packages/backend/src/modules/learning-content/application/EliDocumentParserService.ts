import { Context, type Effect } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { EliAmendingArticle } from '../domain/EliAmendmentRules.js'
import type { EliMetadata, EliPdfInspection } from '../domain/EliDocumentModel.js'
import type { DocumentSection } from '../domain/ReferenceDocumentModel.js'

export class EliDocumentParser extends Context.Service<
  EliDocumentParser,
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
>()('api/modules/learning-content/EliDocumentParser') {}
