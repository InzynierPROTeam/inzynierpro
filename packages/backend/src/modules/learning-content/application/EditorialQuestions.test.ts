import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as fix from '../testing/EditingStubs.js'
import { EditorialQuestions } from './EditorialQuestions.js'
import { EditorialReader } from './ports/EditorialReader.js'

describe('questions as the editorial team sees them', () => {
  it.effect('searches and previews through the reader', () => {
    const recorder = fix.makeRecorder()

    const layer = EditorialQuestions.layer.pipe(
      Layer.provide(
        Layer.mock(EditorialReader, {
          // SAFETY: the service hands the answers on unread.
          search: recorder.answers('search', 'page' as never),
          previews: recorder.answers('previews', []),
        }),
      ),
    )

    // SAFETY: the service hands the filter on unread.
    const filter = { search: 'belka' } as never

    return Effect.gen(function* () {
      const editorialQuestions = yield* EditorialQuestions

      expect(yield* editorialQuestions.search(filter)).toBe('page')
      yield* editorialQuestions.previews([fix.writtenId], [])
      expect(recorder.calls.get('search')).toEqual([filter])
      expect(recorder.calls.get('previews')).toEqual([[fix.writtenId], []])
    }).pipe(Effect.provide(layer))
  })
})
