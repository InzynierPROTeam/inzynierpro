import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as EditionStubs from '../../testing/EditionStubs.js'
import { address, editionId, section, sourceEdition, warning } from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { EliBuildRepository } from '../ports/EliBuildRepository.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as RemoveUnitCommand from './RemoveUnitCommand.js'

const { manager } = SourceUploadStubs

const units = [section('rozdz:1'), section('art:1', { parent: 'rozdz:1' }), section('art:2')]

describe('RemoveUnitCommand', () => {
  it.effect.each([
    { situation: 'a branch', removed: 'rozdz:1', warned: 'art:2', left: '1:art:2' },
    {
      situation: 'a unit with an open warning',
      removed: 'rozdz:1',
      warned: 'art:1',
      left: undefined,
    },
    { situation: 'an unknown address', removed: 'art:9', warned: 'art:2', left: undefined },
    {
      situation: 'a unit a later edition records a move from',
      removed: 'rozdz:1',
      warned: 'art:2',
      recorded: 'art:1',
      left: undefined,
    },
  ])('decides on removing $situation', ({ removed, warned, recorded, left }) => {
    const journal = makeJournal()

    const services = Layer.mergeAll(
      journal.transaction,
      SourceUploadStubs.staffServices(journal),
      EditionStubs.storedEdition(journal, Option.some(sourceEdition())),
      Layer.mock(ReferenceDocumentReader, {
        siblingOrderedEditionSections: () => Effect.succeed(units),
      }),
      Layer.mock(EliBuildReader, {
        editionWarnings: () =>
          Effect.succeed([warning(0, { address: Option.some(address(warned)) })]),
      }),
      Layer.mock(EliBuildRepository, { updateWarnings: () => Effect.void }),
      Layer.mock(SourceReader, {
        relocationSources: () => Effect.succeed(recorded === undefined ? [] : [address(recorded)]),
        editionRelocations: () =>
          Effect.succeed([
            { fromAddress: address('art:8'), toAddress: address('art:1'), reason: 'moved' },
            { fromAddress: address('art:9'), toAddress: address('art:2'), reason: 'moved' },
          ]),
      }),
    )

    return Effect.gen(function* () {
      yield* Effect.exit(
        RemoveUnitCommand.execute({ actorId: manager, editionId, address: address(removed) }),
      )

      expect(journal.entries.filter(entry => entry.startsWith('sections'))).toEqual(
        left === undefined ? [] : [`sections ${left} of ${editionId}`],
      )
      expect(journal.entries.filter(entry => entry.startsWith('drop'))).toEqual(
        left === undefined ? [] : ['drop relocation art:8'],
      )
      expect(journal.entries.at(-1)).toBe(left === undefined ? 'rollback' : 'commit')
    }).pipe(Effect.provide(services))
  })
})
