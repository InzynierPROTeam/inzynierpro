import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Context, Effect, Layer, Option } from 'effect'

import type { EliBaseText } from '../domain/EliDocumentModel.js'
import { OfficialEliPdfUnavailable } from '../domain/Errors.js'
import { EliDocumentParser } from './EliDocumentParserService.js'
import { Eli } from './EliService.js'
import type { EliDocumentParseError, EliReadError } from './Errors.js'

export class EliBaseTextService extends Context.Service<
  EliBaseTextService,
  {
    readonly load: (
      identifier: EliIdentifier,
    ) => Effect.Effect<
      EliBaseText,
      EliReadError | EliDocumentParseError | OfficialEliPdfUnavailable
    >
  }
>()('api/modules/learning-content/EliBaseTextService') {
  static readonly layer = Layer.effect(
    EliBaseTextService,
    Effect.gen(function* () {
      const eli = yield* Eli
      const eliDocumentParser = yield* EliDocumentParser

      return EliBaseTextService.of({
        load: Effect.fn('EliBaseTextService.load')(function* (identifier) {
          const { metadata, pdf } = yield* eli.publication(identifier)

          if (Option.isNone(pdf)) {
            return yield* new OfficialEliPdfUnavailable()
          }

          const [body, sections] = yield* Effect.all(
            [
              eli.pdf(identifier, pdf.value),
              metadata.hasHtml
                ? eli
                    .html(identifier)
                    .pipe(Effect.flatMap(html => eliDocumentParser.sections(html, metadata)))
                : Effect.succeed([]),
            ],
            { concurrency: 'unbounded' },
          )

          const inspection = yield* eliDocumentParser.inspectPdf(body, metadata)

          return { ...metadata, sections, pdf: { body, ...inspection } }
        }),
      })
    }),
  )
}
