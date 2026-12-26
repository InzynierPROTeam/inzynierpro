import { describe, expect, it } from '@effect/vitest'
import { QualificationKindId } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { Effect, Layer } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as EditQualificationKindCommand from './EditQualificationKindCommand.js'
import { PathCatalogueRepository } from './ports/PathCatalogueRepository.js'

const kindId = QualificationKindId.make('70000000-0000-7000-8000-000000000001')

const world = ({ exists = true } = {}) => {
  const journal = fix.makeStaffJournal()

  const layer = Layer.merge(
    journal.staff,
    Layer.mock(PathCatalogueRepository, {
      editKind: id => journal.note(`editKind ${id}`).pipe(Effect.as(exists)),
    }),
  )

  return { journal, layer }
}

const editing = EditQualificationKindCommand.execute({
  actorId: fix.actorId,
  kindId,
  name: 'Projektowanie',
})

describe('editing a qualification kind', () => {
  it.effect('saves the new details and logs it', () => {
    const { journal, layer } = world()

    return Effect.gen(function* () {
      yield* editing

      expect(journal.entries).toContain(`editKind ${kindId}`)
      expect(journal.entries).toContain(`activity edit_qualification_kind ${kindId}`)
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
