import { officialConsolidatedText } from '@inzpro/domain/modules/learning-content/document-edition'
import { Cause, Effect, Layer } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { EliDocumentClient } from '../../application/ports/EliDocumentClient.js'
import * as FileEliAmendmentParsing from './FileEliAmendmentParsing.js'
import * as FileEliPdfParsing from './FileEliPdfParsing.js'
import * as FileEliStructureParsing from './FileEliStructureParsing.js'

const unreadable = (cause: unknown) => new Cause.UnknownError(cause)

const wrap = InfrastructureError.wrap('FileEliDocumentClient')

export const layer = Layer.succeed(
  EliDocumentClient,
  EliDocumentClient.of({
    amendments: Effect.fn('Sources.FileEliDocumentClient.amendments')(function* (...input) {
      return yield* Effect.try({
        try: () => FileEliAmendmentParsing.readEliAmendingArticles(...input),
        catch: unreadable,
      })
    }, wrap),
    sections: Effect.fn('Sources.FileEliDocumentClient.sections')(function* (html, source) {
      const sections = yield* Effect.try({
        try: () =>
          FileEliStructureParsing.importEliStructure(html, source.textKind, source.stateDate),
        catch: unreadable,
      })

      return yield* Effect.mapError(Effect.fromResult(sections), unreadable)
    }, wrap),
    inspectPdf: Effect.fn('Sources.FileEliDocumentClient.inspectPdf')(function* (body, source) {
      return yield* Effect.tryPromise({
        try: () =>
          FileEliPdfParsing.inspectPdf(
            body,
            source.hasHtml,
            source.textKind === officialConsolidatedText,
          ),
        catch: unreadable,
      })
    }, wrap),
  }),
)
