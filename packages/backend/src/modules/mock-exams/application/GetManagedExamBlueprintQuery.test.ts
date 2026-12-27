import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../testing/BlueprintStubs.js'
import * as GetManagedExamBlueprintQuery from './GetManagedExamBlueprintQuery.js'
import { ExamBlueprintReader } from './ports/ExamBlueprintReader.js'

const reading = GetManagedExamBlueprintQuery.execute({
  actorId: fix.actorId,
  blueprintId: fix.blueprintId,
})

const world = ({ found = true } = {}) =>
  Layer.merge(
    fix.makeStaffJournal().staff,
    Layer.mock(ExamBlueprintReader, {
      managed: () => Effect.succeed(found ? Option.some(fix.blueprint) : Option.none()),
    }),
  )

describe('reading one exam blueprint to manage', () => {
  it.effect('returns it', () =>
    Effect.gen(function* () {
      expect(yield* reading).toEqual(fix.blueprint)
    }).pipe(Effect.provide(world())),
  )

  it.effect('refuses one that does not exist', () =>
    Effect.gen(function* () {
      expect((yield* Effect.flip(reading))._tag).toBe('ExamBlueprintNotFound')
    }).pipe(Effect.provide(world({ found: false }))),
  )
})
