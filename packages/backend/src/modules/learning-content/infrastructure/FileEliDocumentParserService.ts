import { officialConsolidatedText } from '@inzpro/domain/modules/learning-content/document-edition'
import { Cause, Effect, Layer } from 'effect'

import { EliDocumentParser } from '../application/EliDocumentParserService.js'
import { toEliDocumentParseError } from '../application/Errors.js'
import { readEliAmendingArticles } from './FileEliAmendmentClient.js'
import { inspectPdf } from './FileEliPdfClient.js'
import { importEliStructure } from './FileEliStructureClient.js'

export const layer = Layer.succeed(
  EliDocumentParser,
  EliDocumentParser.of({
    amendments: Effect.fn('EliDocumentParser.amendments')(function* (...input) {
      return yield* Effect.try({
        try: () => readEliAmendingArticles(...input),
        catch: cause => new Cause.UnknownError(cause),
      }).pipe(toEliDocumentParseError)
    }),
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
