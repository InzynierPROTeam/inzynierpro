import { describe, expect, it } from '@effect/vitest'
import { SectionPosition } from '@inzpro/domain/modules/learning-content/document-section-address'
import { EliWarningIndex } from '@inzpro/domain/modules/learning-content/eli-build'
import { Effect, Layer, Option } from 'effect'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as EditionStubs from '../../testing/EditionStubs.js'
import {
  address,
  buildId,
  editionId,
  section,
  sourceEdition,
  warning,
} from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { EliBuildRepository } from '../ports/EliBuildRepository.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as SaveUnitCommand from './SaveUnitCommand.js'

const { manager } = SourceUploadStubs

const run = (input: {
  readonly original: string | null
  readonly saved: string
  readonly position?: number
  readonly warned?: boolean
  readonly recorded?: string
}) => {
  const journal = makeJournal()

  const services = Layer.mergeAll(
    journal.transaction,
    SourceUploadStubs.staffServices(journal),
    EditionStubs.storedEdition(journal, Option.some(sourceEdition())),
    Layer.mock(StoredFiles, { imageLocations: () => Effect.succeed([]) }),
    Layer.mock(ReferenceDocumentReader, {
      siblingOrderedEditionSections: () => Effect.succeed([section('art:1'), section('art:3')]),
    }),
    Layer.mock(EliBuildReader, { editionWarnings: () => Effect.succeed([warning(0)]) }),
    Layer.mock(EliBuildRepository, {
      updateWarnings: rows =>
        journal.note(
          `warnings ${rows.map(row => `${Option.getOrElse(row.address, () => 'none')}:${String(row.handled)}`).join()}`,
        ),
    }),
    Layer.mock(SourceReader, {
      relocationSources: () =>
        Effect.succeed(input.recorded === undefined ? [] : [address(input.recorded)]),
      editionRelocations: () =>
        Effect.succeed([
          { fromAddress: address('art:8'), toAddress: address('art:1'), reason: 'moved' },
          { fromAddress: address('art:2'), toAddress: address('art:3'), reason: 'moved' },
        ]),
    }),
  )

  const saving = SaveUnitCommand.execute({
    actorId: manager,
    editionId,
    originalAddress: Option.fromNullOr(input.original).pipe(Option.map(address)),
    unit: section(input.saved, { title: 'Changed' }),
    position: SectionPosition.make(input.position ?? 1),
    warning: input.warned
      ? Option.some({ buildId, index: EliWarningIndex.make(0) })
      : Option.none(),
  })

  return { journal, saving: saving.pipe(Effect.provide(services)) }
}

const written = (entries: ReadonlyArray<string>) =>
  entries.filter(entry => /^(sections|warnings|drop|retarget)/u.test(entry))

describe('SaveUnitCommand', () => {
  it.effect('replaces the unit in place without touching warnings or relocations', () => {
    const { journal, saving } = run({ original: 'art:1', saved: 'art:1' })

    return Effect.gen(function* () {
      yield* saving

      expect(written(journal.entries)).toEqual([`sections 1:art:1,2:art:3 of ${editionId}`])
      expect(journal.entries.at(-2)).toBe(`activity save_unit ${editionId}`)
    })
  })

  it.effect('carries warnings and relocations along with a renamed unit', () => {
    const { journal, saving } = run({ original: 'art:1', saved: 'art:8' })

    return Effect.gen(function* () {
      yield* saving

      expect(written(journal.entries)).toEqual([
        'warnings art:8:false',
        'drop relocation art:8',
        `sections 1:art:8,2:art:3 of ${editionId}`,
      ])
    })
  })

  it.effect('handles the warning the save answers', () => {
    const { journal, saving } = run({ original: 'art:1', saved: 'art:1', warned: true })

    return Effect.gen(function* () {
      yield* saving

      expect(written(journal.entries)).toContain('warnings art:1:true')
    })
  })

  it.effect('refuses to rename a unit a later edition records a move from', () => {
    const { journal, saving } = run({ original: 'art:1', saved: 'art:8', recorded: 'art:1' })

    return Effect.gen(function* () {
      expect((yield* Effect.flip(saving))._tag).toBe('UnitRelocationRecorded')
      expect(written(journal.entries)).not.toContain(`sections 1:art:8,2:art:3 of ${editionId}`)
      expect(journal.entries.at(-1)).toBe('rollback')
    })
  })

  it.effect('saves a unit that keeps the address a move was recorded from', () => {
    const { journal, saving } = run({ original: 'art:1', saved: 'art:1', recorded: 'art:1' })

    return Effect.gen(function* () {
      yield* saving

      expect(journal.entries.at(-1)).toBe('commit')
    })
  })

  it.effect('refuses a unit that would take an occupied address', () => {
    const { journal, saving } = run({ original: null, saved: 'art:3' })

    return Effect.gen(function* () {
      expect((yield* Effect.flip(saving))._tag).toBe('SourceConflict')
      expect(written(journal.entries)).toEqual([])
      expect(journal.entries.at(-1)).toBe('rollback')
    })
  })
})
