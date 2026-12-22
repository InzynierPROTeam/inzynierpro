import { Context, type Effect } from 'effect'

import type { EliAmendingArticle } from '../domain/eli-amendment.rules.js'
import type { EliMetadata, EliPdfInspection } from '../domain/eli-document.model.js'
import type { DocumentSection } from '../domain/reference-document.model.js'
import type { EliDocumentParseError } from './errors.js'

export class EliDocumentParser extends Context.Service<
  EliDocumentParser,
  {
    readonly amendments: (
      html: string,
      acceptedIdentifiers: ReadonlyArray<string>,
      documentTitle: string,
      articles: ReadonlyArray<string> | undefined,
    ) => Effect.Effect<ReadonlyArray<EliAmendingArticle>, EliDocumentParseError>
    readonly sections: (
      html: string,
      source: Pick<EliMetadata, 'textKind' | 'stateDate'>,
    ) => Effect.Effect<ReadonlyArray<DocumentSection>, EliDocumentParseError>
    readonly inspectPdf: (
      body: Uint8Array,
      source: Pick<EliMetadata, 'textKind' | 'hasHtml'>,
    ) => Effect.Effect<EliPdfInspection, EliDocumentParseError>
  }
>()('api/modules/learning-content/EliDocumentParser') {}
