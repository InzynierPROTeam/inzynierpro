import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import type { SourceEdition } from '../../domain/SourceModel.js'
import * as EditionStubs from '../../testing/EditionStubs.js'
import { address, day, editionId, sourceEdition } from '../../testing/SourceSamples.js'
import { EliBuildRepository } from '../ports/EliBuildRepository.js'
import { SourceReader } from '../ports/SourceReader.js'
import { EditionDiscarding } from './EditionDiscarding.js'

const scenario = (edition: Option.Option<SourceEdition>, builtUpon = false) => {
  const journal = makeJournal()

  return {
    journal,
    layer: EditionDiscarding.layer.pipe(
      Layer.provide(
        Layer.mergeAll(
          EditionStubs.storedEdition(journal, edition),
          Layer.mock(EliBuildRepository, {
            removeEditionBuilds: id => journal.note(`remove builds of ${id}`),
          }),
          Layer.mock(SourceReader, {
            relocationSources: () => Effect.succeed(builtUpon ? [address('art:1')] : []),
          }),
        ),
      ),
    ),
  }
}

const lockDiscardable = EditionDiscarding.use(discarding => discarding.lockDiscardable(editionId))

const outcome = lockDiscardable.pipe(
  Effect.as('discardable'),
  Effect.catchTags({ EditionInUse: ({ reason }) => Effect.succeed(reason) }),
  Effect.catch(error => Effect.succeed(error._tag)),
)

describe('EditionDiscarding', () => {
  it.effect.each([
    { situation: 'an unused draft', edition: sourceEdition(), expected: 'discardable' },
    {
      situation: 'a draft a later edition records moves from',
      edition: sourceEdition(),
      builtUpon: true,
      expected: 'relocations',
    },
    {
      situation: 'a published edition',
      edition: sourceEdition({ publishedAt: Option.some(day('2025-02-01')) }),
      expected: 'SourceConflict',
    },
    { situation: 'an unknown edition', expected: 'ReferenceDocumentNotFound' },
  ])('decides on discarding $situation', ({ edition, builtUpon, expected }) => {
    const { journal, layer } = scenario(Option.fromUndefinedOr(edition), builtUpon)

    return Effect.gen(function* () {
      expect(yield* outcome).toBe(expected)
      expect(journal.entries[0]).toBe(`lock edition ${editionId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect('removes the builds of an edition before the edition', () => {
    const { journal, layer } = scenario(Option.some(sourceEdition()))

    return Effect.gen(function* () {
      yield* EditionDiscarding.use(discarding => discarding.discard(editionId))

      expect(journal.entries).toEqual([
        `remove builds of ${editionId}`,
        `remove edition ${editionId}`,
      ])
    }).pipe(Effect.provide(layer))
  })
})
