import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Context, Effect, Layer, Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { EliBaseText } from '../../domain/eli-import/EliDocumentModel.js'
import { type EliUnavailable, OfficialEliPdfUnavailable } from '../../domain/EliErrors.js'
import { EliClient } from '../ports/EliClient.js'
import { EliDocumentClient } from '../ports/EliDocumentClient.js'

export class EliBaseTextService extends Context.Service<
  EliBaseTextService,
  {
    readonly load: (
      identifier: EliIdentifier,
    ) => Effect.Effect<
      EliBaseText,
      InfrastructureError | EliUnavailable | OfficialEliPdfUnavailable
    >
  }
>()('backend/sources/EliBaseTextService') {
  static readonly layer = Layer.effect(
    EliBaseTextService,
    Effect.gen(function* () {
      const eliClient = yield* EliClient
      const eliDocumentClient = yield* EliDocumentClient

      return EliBaseTextService.of({
        load: Effect.fn('Sources.EliBaseTextService.load')(function* (identifier) {
          const { metadata, pdf } = yield* eliClient.publication(identifier)

          if (Option.isNone(pdf)) {
            return yield* new OfficialEliPdfUnavailable()
          }

          const [body, sections] = yield* Effect.all(
            [
              eliClient.pdf(identifier, pdf.value),
              metadata.hasHtml
                ? eliClient
                    .html(identifier)
                    .pipe(Effect.flatMap(html => eliDocumentClient.sections(html, metadata)))
                : Effect.succeed([]),
            ],
            { concurrency: 'unbounded' },
          )

          const inspection = yield* eliDocumentClient.inspectPdf(body, metadata)

          return { ...metadata, sections, pdf: { body, ...inspection } }
        }),
      })
    }),
  )
}
