import { describe, expect, it } from '@effect/vitest'
import { QualificationScopeId } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as CreateQualificationScopeCommand from './CreateQualificationScopeCommand.js'
import { PathCatalogueRepository } from './ports/PathCatalogueRepository.js'

const id = QualificationScopeId.make('80000000-0000-7000-8000-000000000099')

const world = ({ taken = false } = {}) => {
  const journal = fix.makeStaffJournal()

  const layer = Layer.merge(
    journal.staff,
    Layer.mock(PathCatalogueRepository, {
      createScope: () => Effect.succeed(taken ? Option.none() : Option.some(id)),
    }),
  )

  return { journal, layer }
}

const creating = CreateQualificationScopeCommand.execute({
  actorId: fix.actorId,
  entry: { code: 'nowa-pozycja', name: 'Nowa pozycja' },
})

describe('creating a qualification scope', () => {
  it.effect('saves it and logs it', () => {
    const { journal, layer } = world()

    return Effect.gen(function* () {
      expect(yield* creating).toEqual({ id })
      expect(journal.entries).toContain(`activity create_qualification_scope ${id}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses a code already taken', () => {
    const { journal, layer } = world({ taken: true })

    return Effect.gen(function* () {
      expect((yield* Effect.flip(creating))._tag).toBe('CatalogueCodeTaken')
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
