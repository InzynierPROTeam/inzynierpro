import { Context, type Effect } from 'effect'

import type { EliMetadata, EliPdfInspection } from '../domain/eli-document.model.js'
import type { DocumentSection } from '../domain/reference-document.model.js'
import type { EliDocumentParseError } from './errors.js'

export class EliDocumentParser extends Context.Service<
  EliDocumentParser,
  {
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
