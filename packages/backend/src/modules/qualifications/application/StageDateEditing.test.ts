import { describe, expect, it } from '@effect/vitest'
import { DateTime, Effect, Layer, Option } from 'effect'
import { TestClock } from 'effect/testing'

import * as process from '../testing/ProcessStubs.js'
import { ProcessEditingRepository } from './ports/ProcessEditingRepository.js'
import { StageDateEditing } from './StageDateEditing.js'

const save = StageDateEditing.use(stageDateEditing =>
  stageDateEditing.save(process.scope, process.dateEntry),
)

const withService = <A, E>(layer: Layer.Layer<A | ProcessEditingRepository, E>) =>
  StageDateEditing.layer.pipe(Layer.provideMerge(layer))

describe('editing stage dates', () => {
  it.effect('refuses a stage that does not exist', () => {
    const { layer } = process.processWorld({ found: false })

    return Effect.gen(function* () {
      expect((yield* Effect.flip(save))._tag).toBe('ChamberRecordNotFound')
    }).pipe(Effect.provide(withService(layer)))
  })

  it.effect.each([
    { change: 'marks moved values as changed now', isConfirmed: true, changedAt: 5000 },
    { change: 'keeps the mark of unchanged values', isConfirmed: false, changedAt: 1000 },
  ])('$change', ({ isConfirmed, changedAt }) => {
    const { journal, layer } = process.processWorld({
      current: Option.some({
        ...process.dateEntry,
        isConfirmed,
        id: process.dateId,
        changedAt: Option.some(DateTime.makeUnsafe(1000)),
      }),
    })

    return Effect.gen(function* () {
      yield* TestClock.setTime(5000)
      yield* save

      expect(journal.entries).toContain(`save date changed ${changedAt}`)
    }).pipe(Effect.provide(withService(layer)))
  })

  it.effect.each([
    { added: 'a first shared date', district: Option.none(), changedAt: null },
    {
      added: 'a district date that differs from the shared one',
      district: Option.some(process.districtChamberId),
      changedAt: 5000,
    },
  ])('marks $added only when it moves a date', ({ district, changedAt }) => {
    const { journal, layer } = process.processWorld({
      shared: Option.map(district, () => ({
        ...process.dateEntry,
        isConfirmed: true,
        id: process.dateId,
        changedAt: Option.none(),
      })),
    })

    return Effect.gen(function* () {
      yield* TestClock.setTime(5000)
      const stageDateEditing = yield* StageDateEditing

      yield* stageDateEditing.save(
        { ...process.scope, districtChamberId: district },
        process.dateEntry,
      )

      expect(journal.entries).toContain(`create date changed ${changedAt}`)
    }).pipe(Effect.provide(withService(layer)))
  })
})
