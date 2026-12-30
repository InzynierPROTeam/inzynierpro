import { expect, it } from '@effect/vitest'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Layer } from 'effect'

import { SearchIndexRepository } from './ports/SearchIndexRepository.js'
import { SearchIndex } from './SearchIndex.js'

it.effect('replaces document and unit entries together when the current edition changes', () => {
  const calls: unknown[] = []
  const id = ReferenceDocumentId.make('20000000-0000-7000-8000-000000000001')

  const repository = Layer.mock(SearchIndexRepository)({
    refresh: input =>
      Effect.sync(() => {
        calls.push(input)
      }),
  })

  return Effect.gen(function* () {
    const searchIndex = yield* SearchIndex
    yield* searchIndex.edition(id)
    expect(calls).toEqual([
      { target: 'document', id },
      { target: 'fragment', id },
    ])
  }).pipe(Effect.provide(SearchIndex.layer.pipe(Layer.provide(repository))))
})
