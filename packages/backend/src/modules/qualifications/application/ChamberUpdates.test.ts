import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import type { ChamberUpdate } from '../domain/ChamberUpdate.js'
import * as samples from '../testing/ChamberUpdateSamples.js'
import { contactWorld } from '../testing/ContactStubs.js'
import { ChamberRecords } from './ChamberRecords.js'
import { ChamberUpdates } from './ChamberUpdates.js'
import { ExamSessionEditing } from './ExamSessionEditing.js'
import { ChamberDirectoryRepository } from './ports/ChamberDirectoryRepository.js'
import { ProcessEditingRepository } from './ports/ProcessEditingRepository.js'
import { StageDateEditing } from './StageDateEditing.js'

const world = (current: ChamberUpdate) => {
  const contacts = contactWorld()

  const layer = ChamberUpdates.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        contacts.layer,
        Layer.mock(ChamberRecords)({
          read: () =>
            Effect.succeed({
              chamber: { kind: 'general', id: samples.officeChange.owner.id, shortName: 'PIIB' },
              name: Option.none(),
              current: Option.some(current),
            }),
        }),
        Layer.mock(ChamberDirectoryRepository)({}),
        Layer.mock(ProcessEditingRepository)({}),
        Layer.mock(ExamSessionEditing)({}),
        Layer.mock(StageDateEditing)({}),
      ),
    ),
  )

  return { journal: contacts.journal, layer }
}

const apply = ChamberUpdates.use(chamberUpdates =>
  chamberUpdates.apply(samples.officeChange, Option.some(samples.officeBefore)),
)

describe('applying a chamber update', () => {
  it.effect('writes the proposed values', () => {
    const { journal, layer } = world(samples.officeBefore)

    return Effect.gen(function* () {
      const { announcement } = yield* apply

      expect(journal.entries).toEqual(['save office 0'])
      expect(announcement).toEqual(Option.none())
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses a record that changed since the proposal', () => {
    const { journal, layer } = world(samples.officeChange)

    return Effect.gen(function* () {
      expect((yield* Effect.flip(apply))._tag).toBe('ChamberUpdateOutdated')
      expect(journal.entries).toEqual([])
    }).pipe(Effect.provide(layer))
  })
})
