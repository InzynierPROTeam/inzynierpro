import { officialConsolidatedText } from '@inzpro/domain/modules/learning-content/document-edition'
import { Cause, Effect, Layer } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { EliDocumentClient } from '../../application/ports/EliDocumentClient.js'
import * as FileEliAmendmentClient from './FileEliAmendmentClient.js'
import * as FileEliPdfClient from './FileEliPdfClient.js'
import * as FileEliStructureClient from './FileEliStructureClient.js'

const unreadable = (cause: unknown) => new Cause.UnknownError(cause)

const wrap = InfrastructureError.wrap('FileEliDocumentClient')

export const layer = Layer.succeed(
  EliDocumentClient,
  EliDocumentClient.of({
    amendments: Effect.fn('FileEliDocumentClient.amendments')(function* (...input) {
      return yield* Effect.try({
        try: () => FileEliAmendmentClient.readEliAmendingArticles(...input),
        catch: unreadable,
      })
    }, wrap),
    sections: Effect.fn('FileEliDocumentClient.sections')(function* (html, source) {
      const sections = yield* Effect.try({
        try: () =>
          FileEliStructureClient.importEliStructure(html, source.textKind, source.stateDate),
        catch: unreadable,
      })

      return yield* Effect.mapError(Effect.fromResult(sections), unreadable)
    }, wrap),
    inspectPdf: Effect.fn('FileEliDocumentClient.inspectPdf')(function* (body, source) {
      return yield* Effect.tryPromise({
        try: () =>
          FileEliPdfClient.inspectPdf(
            body,
            source.hasHtml,
            source.textKind === officialConsolidatedText,
          ),
        catch: unreadable,
      })
    }, wrap),
  }),
)
