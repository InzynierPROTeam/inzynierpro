import { describe, expect, it } from '@effect/vitest'
import { QualificationScopeId } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { Effect, Layer } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as EditQualificationScopeCommand from './EditQualificationScopeCommand.js'
import { PathCatalogueRepository } from './ports/PathCatalogueRepository.js'

const scopeId = QualificationScopeId.make('80000000-0000-7000-8000-000000000001')

const world = ({ exists = true } = {}) => {
  const journal = fix.makeStaffJournal()

  const layer = Layer.merge(
    journal.staff,
    Layer.mock(PathCatalogueRepository, {
      editScope: id => journal.note(`editScope ${id}`).pipe(Effect.as(exists)),
    }),
  )

  return { journal, layer }
}

const editing = EditQualificationScopeCommand.execute({
  actorId: fix.actorId,
  scopeId,
  name: 'Bez ograniczeń',
})

describe('editing a qualification scope', () => {
  it.effect('saves the new details and logs it', () => {
    const { journal, layer } = world()

    return Effect.gen(function* () {
      yield* editing

      expect(journal.entries).toContain(`editScope ${scopeId}`)
      expect(journal.entries).toContain(`activity edit_qualification_scope ${scopeId}`)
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
