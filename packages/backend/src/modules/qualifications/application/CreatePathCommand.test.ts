import { describe, expect, it } from '@effect/vitest'
import { QualificationKindId } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { QualificationScopeId } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as CreatePathCommand from './CreatePathCommand.js'
import { PathCatalogueRepository } from './ports/PathCatalogueRepository.js'

const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000099')

const path = {
  name: 'Drogowa, projektowanie',
  specializationId: SpecializationId.make('60000000-0000-7000-8000-000000000001'),
  qualificationKindId: QualificationKindId.make('70000000-0000-7000-8000-000000000001'),
  qualificationScopeId: QualificationScopeId.make('80000000-0000-7000-8000-000000000001'),
}

const world = ({ hasParts = true, taken = false } = {}) => {
  const journal = fix.makeStaffJournal()

  const layer = Layer.merge(
    journal.staff,
    Layer.mock(PathCatalogueRepository, {
      hasParts: () => Effect.succeed(hasParts),
      createPath: () => Effect.succeed(taken ? Option.none() : Option.some(pathId)),
    }),
  )

  return { journal, layer }
}

const creating = CreatePathCommand.execute({ actorId: fix.actorId, path })

describe('creating a qualification path', () => {
  it.effect('saves it and logs it', () => {
    const { journal, layer } = world()

    return Effect.gen(function* () {
      expect(yield* creating).toEqual({ id: pathId })
      expect(journal.entries).toContain(`activity create_path ${pathId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect.each([
    {
      situation: 'a part that is not in the catalogue',
      given: { hasParts: false },
      tag: 'PathCatalogueEntryMissing',
    },
    {
      situation: 'a combination already taken',
      given: { taken: true },
      tag: 'PathAlreadyCatalogued',
    },
  ])('refuses $situation', ({ given, tag }) => {
    const { journal, layer } = world(given)

    return Effect.gen(function* () {
      expect((yield* Effect.flip(creating))._tag).toBe(tag)
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
