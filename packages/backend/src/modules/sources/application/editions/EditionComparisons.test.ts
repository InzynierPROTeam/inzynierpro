import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import {
  day,
  editionId,
  otherDocumentId,
  otherEditionId,
  section,
  sourceEdition,
} from '../../testing/SourceSamples.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import { SourceReader } from '../ports/SourceReader.js'
import { EditionComparisons } from './EditionComparisons.js'

const older = sourceEdition({ publishedAt: Option.some(day('2025-01-02')) })

const newer = sourceEdition({ id: otherEditionId, effectiveFrom: day('2026-01-01') })

const comparing = (editions: ReadonlyArray<ReturnType<typeof sourceEdition>>) => {
  const spans: Array<string> = []

  const services = EditionComparisons.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        Layer.mock(SourceReader, {
          edition: id =>
            Effect.succeed(Option.fromUndefinedOr(editions.find(edition => edition.id === id))),
          relocationsBetween: (_, from, to) => {
            spans.push(`${from.id} to ${to.id}`)

            return Effect.succeed([])
          },
        }),
        Layer.mock(ReferenceDocumentReader, {
          siblingOrderedEditionSections: id =>
            Effect.succeed(id === editionId ? [section('art:1')] : [section('art:2')]),
        }),
      ),
    ),
  )

  const compare = (fromEditionId = editionId, toEditionId = otherEditionId) =>
    Effect.flatMap(EditionComparisons, comparisons =>
      comparisons.compare({ fromEditionId, toEditionId }),
    ).pipe(Effect.provide(services))

  return { spans, compare }
}

describe('EditionComparisons', () => {
  it.effect.each([
    { from: editionId, to: otherEditionId },
    { from: otherEditionId, to: editionId },
  ])('follows relocations from the older edition, whichever way it is asked', ({ from, to }) => {
    const { spans, compare } = comparing([older, newer])

    return Effect.gen(function* () {
      const comparison = yield* compare(from, to)

      expect(spans).toEqual([`${editionId} to ${otherEditionId}`])
      expect(comparison.published).toBe(false)
      expect(comparison.fragments).not.toEqual([])
    })
  })

  it.effect.each([
    { situation: 'a missing edition', editions: [older], failure: 'ReferenceDocumentNotFound' },
    {
      situation: 'editions of two documents',
      editions: [older, { ...newer, documentId: otherDocumentId }],
      failure: 'SourceConflict',
    },
  ])('refuses $situation', ({ editions, failure }) => {
    const { compare } = comparing(editions)

    return Effect.gen(function* () {
      expect((yield* Effect.flip(compare()))._tag).toBe(failure)
    })
  })

  it.effect('refuses an edition compared with itself', () => {
    const { compare } = comparing([older, newer])

    return Effect.gen(function* () {
      expect((yield* Effect.flip(compare(editionId, editionId)))._tag).toBe('SourceConflict')
    })
  })
})
