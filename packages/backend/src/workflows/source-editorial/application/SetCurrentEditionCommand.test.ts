import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { EditionPublication } from '~backend/modules/sources/public.js'

import {
  actorId,
  fromEditionId,
  sourceEditorialStubs,
  toEditionId,
} from '../testing/SourceEditorialStubs.js'
import * as SetCurrentEditionCommand from './SetCurrentEditionCommand.js'

const stubs = (previous: Option.Option<typeof fromEditionId>) => {
  const { entries, layer } = sourceEditorialStubs()

  return {
    entries,
    layer: Layer.merge(
      layer,
      Layer.mock(EditionPublication)({ makeCurrent: () => Effect.succeed(previous) }),
    ),
  }
}

const makeCurrent = SetCurrentEditionCommand.execute({ actorId, editionId: toEditionId })

describe('SetCurrentEditionCommand', () => {
  it.effect('opens checks against the edition it replaces, in the same transaction', () => {
    const { entries, layer } = stubs(Option.some(fromEditionId))

    return Effect.gen(function* () {
      yield* makeCurrent

      expect(entries).toEqual(['begin', 'compare', 'register 1', 'commit'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('opens none when no edition was current', () => {
    const { entries, layer } = stubs(Option.none())

    return Effect.gen(function* () {
      yield* makeCurrent

      expect(entries).toEqual(['begin', 'commit'])
    }).pipe(Effect.provide(layer))
  })
})
