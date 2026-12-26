import { describe, expect, it } from '@effect/vitest'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import { PathCatalogueRepository } from './ports/PathCatalogueRepository.js'
import * as SetPathPublicationCommand from './SetPathPublicationCommand.js'

const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000001')

const world = ({ exists = true } = {}) => {
  const journal = fix.makeStaffJournal()

  const layer = Layer.merge(
    journal.staff,
    Layer.mock(PathCatalogueRepository, {
      setPublished: (id, published) =>
        journal.note(`publish ${id} ${published}`).pipe(Effect.as(exists)),
    }),
  )

  return { journal, layer }
}

const unpublishing = SetPathPublicationCommand.execute({
  actorId: fix.actorId,
  pathId,
  published: false,
})

describe('publishing a qualification path', () => {
  it.effect('takes it out of publication and logs it', () => {
    const { journal, layer } = world()

    return Effect.gen(function* () {
      yield* unpublishing

      expect(journal.entries).toContain(`publish ${pathId} false`)
      expect(journal.entries).toContain(`activity set_path_publication ${pathId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses a path that does not exist', () => {
    const { journal, layer } = world({ exists: false })

    return Effect.gen(function* () {
      expect((yield* Effect.flip(unpublishing))._tag).toBe('PathCatalogueEntryMissing')
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
