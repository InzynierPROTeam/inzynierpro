import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { documentId, otherDocumentId, sourceDocument } from '../../testing/SourceSamples.js'
import { ReferenceDocumentRepository } from '../ports/ReferenceDocumentRepository.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as DocumentIdentity from './DocumentIdentity.js'

const code = sourceDocument().code

const holding = (holder: Option.Option<ReturnType<typeof sourceDocument>>) => {
  const journal = makeJournal()

  const services = Layer.mergeAll(
    Layer.mock(SourceReader, {
      byCode: () => Effect.succeed(holder),
      byEliIdentifier: () => Effect.succeed(holder),
    }),
    Layer.mock(ReferenceDocumentRepository, {
      lockEliIdentifier: identifier => journal.note(`lock ${identifier}`),
    }),
  )

  return { journal, services }
}

const situations = [
  { situation: 'nothing holds it', holder: Option.none(), current: Option.none(), free: true },
  {
    situation: 'the edited document holds it',
    holder: Option.some(sourceDocument()),
    current: Option.some(documentId),
    free: true,
  },
  {
    situation: 'another document holds it',
    holder: Option.some(sourceDocument({ id: otherDocumentId })),
    current: Option.some(documentId),
    free: false,
  },
  {
    situation: 'a new document asks for a held one',
    holder: Option.some(sourceDocument()),
    current: Option.none(),
    free: false,
  },
]

describe('requireUniqueCode', () => {
  it.effect.each(situations)('decides when $situation', ({ holder, current, free }) => {
    const { services } = holding(holder)

    return Effect.gen(function* () {
      const exit = yield* Effect.exit(DocumentIdentity.requireUniqueCode(code, current))

      expect(exit._tag).toBe(free ? 'Success' : 'Failure')
    }).pipe(Effect.provide(services))
  })
})

describe('claimEliIdentity', () => {
  it.effect.each(situations)('locks the act and decides when $situation', row => {
    const { journal, services } = holding(row.holder)

    const input = sourceDocument({
      eliIdentifier: Option.some('https://eli.gov.pl/eli/DU/2024/10'),
    })

    return Effect.gen(function* () {
      const result = yield* Effect.option(DocumentIdentity.claimEliIdentity(input, row.current))

      expect(Option.map(result, document => document.eliIdentifier)).toEqual(
        row.free ? Option.some(Option.some('DU/2024/10')) : Option.none(),
      )
      expect(journal.entries).toEqual(['lock DU/2024/10'])
    }).pipe(Effect.provide(services))
  })

  it.effect('leaves a document without an ELI address alone', () => {
    const { journal, services } = holding(Option.none())
    const input = sourceDocument({ eliIdentifier: Option.some('not an act') })

    return Effect.gen(function* () {
      expect(yield* DocumentIdentity.claimEliIdentity(input, Option.none())).toBe(input)
      expect(journal.entries).toEqual([])
    }).pipe(Effect.provide(services))
  })
})
