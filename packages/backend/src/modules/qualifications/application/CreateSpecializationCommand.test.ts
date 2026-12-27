import { describe, expect, it } from '@effect/vitest'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as CreateSpecializationCommand from './CreateSpecializationCommand.js'
import { PathCatalogueRepository } from './ports/PathCatalogueRepository.js'

const specializationId = SpecializationId.make('60000000-0000-7000-8000-000000000099')

const entry = {
  code: 'nowa-specjalnosc',
  name: 'Nowa specjalność',
  description: Option.none<string>(),
  generalChamberId: GeneralChamberId.make('40000000-0000-7000-8000-000000000001'),
}

const world = ({ hasChamber = true, taken = false } = {}) => {
  const journal = fix.makeStaffJournal()

  const layer = Layer.merge(
    journal.staff,
    Layer.mock(PathCatalogueRepository, {
      hasChamber: () => Effect.succeed(hasChamber),
      createSpecialization: () =>
        Effect.succeed(taken ? Option.none() : Option.some(specializationId)),
    }),
  )

  return { journal, layer }
}

const creating = CreateSpecializationCommand.execute({ actorId: fix.actorId, entry })

describe('creating a specialization', () => {
  it.effect('saves it and logs it', () => {
    const { journal, layer } = world()

    return Effect.gen(function* () {
      expect(yield* creating).toEqual({ id: specializationId })
      expect(journal.entries).toContain(`activity create_specialization ${specializationId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect.each([
    {
      situation: 'a chamber that does not exist',
      given: { hasChamber: false },
      tag: 'PathCatalogueEntryMissing',
    },
    { situation: 'a code already taken', given: { taken: true }, tag: 'CatalogueCodeTaken' },
  ])('refuses $situation', ({ given, tag }) => {
    const { journal, layer } = world(given)

    return Effect.gen(function* () {
      expect((yield* Effect.flip(creating))._tag).toBe(tag)
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
