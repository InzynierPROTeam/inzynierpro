import { officialConsolidatedText } from '@inzpro/domain/modules/learning-content/document-edition'
import { Cause, Effect, Layer } from 'effect'

import { EliDocumentParser } from '../application/eli-document-parser.service.js'
import { toEliDocumentParseError } from '../application/errors.js'
import { inspectPdf } from './eli-pdf.client.file.js'
import { importEliStructure } from './eli-structure.client.file.js'

export const layer = Layer.succeed(
  EliDocumentParser,
  EliDocumentParser.of({
    sections: Effect.fn('EliDocumentParser.sections')(function* (html, source) {
      return yield* Effect.try({
        try: () => importEliStructure(html, source.textKind, source.stateDate),
        catch: cause => new Cause.UnknownError(cause),
      }).pipe(toEliDocumentParseError)
    }),
    inspectPdf: Effect.fn('EliDocumentParser.inspectPdf')(function* (body, source) {
      return yield* Effect.tryPromise({
        try: () => inspectPdf(body, source.hasHtml, source.textKind === officialConsolidatedText),
        catch: cause => new Cause.UnknownError(cause),
      }).pipe(toEliDocumentParseError)
    }),
  }),
)
