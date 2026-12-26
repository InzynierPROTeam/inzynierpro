import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as EditionStubs from '../../testing/EditionStubs.js'
import { address, editionId, otherEditionId, sourceEdition } from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as RecordRelocationCommand from './RecordRelocationCommand.js'

const { manager } = SourceUploadStubs

describe('RecordRelocationCommand', () => {
  it.effect.each([
    { situation: 'a new move', to: 'art:2', recorded: false, accepted: true },
    { situation: 'a move to the same address', to: 'art:1', recorded: false, accepted: false },
    { situation: 'a second move of a unit', to: 'art:2', recorded: true, accepted: false },
  ])('decides on $situation', ({ to, recorded, accepted }) => {
    const journal = makeJournal()

    const services = Layer.mergeAll(
      journal.transaction,
      SourceUploadStubs.staffServices(journal),
      EditionStubs.storedEdition(journal, Option.some(sourceEdition())),
      Layer.mock(SourceReader, {
        hasRelocation: () => Effect.succeed(recorded),
        previousStructuredEdition: () =>
          Effect.succeedSome({ id: otherEditionId, effectiveFrom: sourceEdition().effectiveFrom }),
      }),
    )

    return Effect.gen(function* () {
      yield* Effect.exit(
        RecordRelocationCommand.execute({
          actorId: manager,
          editionId,
          relocation: { fromAddress: address('art:1'), toAddress: address(to), reason: 'moved' },
        }),
      )

      expect(
        journal.entries.includes(`relocate art:1 to ${to} in ${editionId} after ${otherEditionId}`),
      ).toBe(accepted)
      expect(journal.entries.at(-1)).toBe(accepted ? 'commit' : 'rollback')
    }).pipe(Effect.provide(services))
  })
})
