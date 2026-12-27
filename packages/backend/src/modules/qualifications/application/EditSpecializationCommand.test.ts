import { describe, expect, it } from '@effect/vitest'
import { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as EditSpecializationCommand from './EditSpecializationCommand.js'
import { PathCatalogueRepository } from './ports/PathCatalogueRepository.js'

const specializationId = SpecializationId.make('60000000-0000-7000-8000-000000000001')

const world = ({ exists = true } = {}) => {
  const journal = fix.makeStaffJournal()

  const layer = Layer.merge(
    journal.staff,
    Layer.mock(PathCatalogueRepository, {
      editSpecialization: id => journal.note(`editSpecialization ${id}`).pipe(Effect.as(exists)),
    }),
  )

  return { journal, layer }
}

const editing = EditSpecializationCommand.execute({
  actorId: fix.actorId,
  specializationId,
  name: 'Inżynieria drogowa',
  description: Option.none(),
})

describe('editing a specialization', () => {
  it.effect('saves the new details and logs it', () => {
    const { journal, layer } = world()

    return Effect.gen(function* () {
      yield* editing

      expect(journal.entries).toContain(`editSpecialization ${specializationId}`)
      expect(journal.entries).toContain(`activity edit_specialization ${specializationId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses an entry that is not in the catalogue', () => {
    const { journal, layer } = world({ exists: false })

    return Effect.gen(function* () {
      expect((yield* Effect.flip(editing))._tag).toBe('PathCatalogueEntryMissing')
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
