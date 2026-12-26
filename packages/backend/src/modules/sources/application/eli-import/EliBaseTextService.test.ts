import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import { actId, baseText, metadata } from '../../testing/EliSamples.js'
import { section } from '../../testing/SourceSamples.js'
import { EliClient } from '../ports/EliClient.js'
import { EliDocumentClient } from '../ports/EliDocumentClient.js'
import { EliBaseTextService } from './EliBaseTextService.js'

const service = (input: { readonly hasHtml: boolean; readonly pdf: boolean }) =>
  EliBaseTextService.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        Layer.mock(EliClient, {
          publication: () =>
            Effect.succeed({
              metadata: metadata({ hasHtml: input.hasHtml }),
              pdf: input.pdf ? Option.some({ name: 'a.pdf', category: 'T' }) : Option.none(),
            }),
          pdf: () => Effect.succeed(baseText().pdf.body),
          html: () => Effect.succeed('<html></html>'),
        }),
        Layer.mock(EliDocumentClient, {
          sections: () => Effect.succeed([section('art:1')]),
          inspectPdf: () =>
            Effect.succeed({
              pageCount: baseText().pdf.pageCount,
              articleCount: baseText().pdf.articleCount,
            }),
        }),
      ),
    ),
  )

const load = Effect.flatMap(EliBaseTextService, texts => texts.load(actId))

describe('EliBaseTextService', () => {
  it.effect.each([
    { hasHtml: true, addresses: ['art:1'] },
    { hasHtml: false, addresses: [] },
  ])('reads sections only of an act published as HTML: $hasHtml', ({ hasHtml, addresses }) =>
    Effect.gen(function* () {
      const text = yield* load

      expect(text.sections.map(unit => unit.address)).toEqual(addresses)
      expect(text.pdf).toEqual(baseText().pdf)
    }).pipe(Effect.provide(service({ hasHtml, pdf: true }))),
  )

  it.effect('refuses an act without an official PDF', () =>
    Effect.gen(function* () {
      expect((yield* Effect.flip(load))._tag).toBe('OfficialEliPdfUnavailable')
    }).pipe(Effect.provide(service({ hasHtml: true, pdf: false }))),
  )
})
