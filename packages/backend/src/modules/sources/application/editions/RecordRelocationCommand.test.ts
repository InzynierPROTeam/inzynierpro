import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as EditionStubs from '../../testing/EditionStubs.js'
import {
  address,
  editionId,
  otherEditionId,
  section,
  sourceEdition,
} from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as RecordRelocationCommand from './RecordRelocationCommand.js'

const { manager } = SourceUploadStubs

const units = new Map([
  [otherEditionId, ['art:1', 'art:5']],
  [editionId, ['art:1', 'art:2']],
])

describe('RecordRelocationCommand', () => {
  it.effect.each([
    { situation: 'a new move', from: 'art:1', to: 'art:2', outcome: 'recorded' },
    { situation: 'a move to the same address', from: 'art:1', to: 'art:1' },
    { situation: 'a second move of a unit', from: 'art:1', to: 'art:2', recorded: true },
    {
      situation: 'a source absent from the previous edition',
      from: 'art:2',
      to: 'art:1',
      outcome: 'source_missing',
    },
    {
      situation: 'a target absent from the edited edition',
      from: 'art:1',
      to: 'art:5',
      outcome: 'target_missing',
    },
    {
      situation: 'an edition with nothing to move from',
      from: 'art:1',
      to: 'art:2',
      first: true,
      outcome: 'no_previous_edition',
    },
  ])('decides on $situation', ({ from, to, recorded, first, outcome = 'SourceConflict' }) => {
    const journal = makeJournal()

    const services = Layer.mergeAll(
      journal.transaction,
      SourceUploadStubs.staffServices(journal),
      EditionStubs.storedEdition(journal, Option.some(sourceEdition())),
      Layer.mock(SourceReader, {
        hasRelocation: () => Effect.succeed(recorded === true),
        previousStructuredEdition: () =>
          first === true ? Effect.succeedNone : Effect.succeedSome({ id: otherEditionId }),
      }),
      Layer.mock(ReferenceDocumentReader, {
        editionSectionsAt: (id, addresses) =>
          Effect.succeed(
            addresses.filter(value => units.get(id)?.includes(value)).map(value => section(value)),
          ),
      }),
    )

    return Effect.gen(function* () {
      const result = yield* RecordRelocationCommand.execute({
        actorId: manager,
        editionId,
        relocation: { fromAddress: address(from), toAddress: address(to), reason: 'moved' },
      }).pipe(
        Effect.as('recorded'),
        Effect.catchTags({ RelocationRefused: ({ reason }) => Effect.succeed(reason) }),
        Effect.catch(error => Effect.succeed(error._tag)),
      )

      expect(result).toBe(outcome)
      expect(
        journal.entries.includes(
          `relocate ${from} to ${to} in ${editionId} after ${otherEditionId}`,
        ),
      ).toBe(outcome === 'recorded')
      expect(journal.entries.at(-1)).toBe(outcome === 'recorded' ? 'commit' : 'rollback')
    }).pipe(Effect.provide(services))
  })
})
