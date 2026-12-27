import { describe, expect, it } from '@effect/vitest'
import { DateTime, Effect, Option } from 'effect'
import { TestClock } from 'effect/testing'

import * as fix from '../testing/CatalogueStubs.js'
import * as process from '../testing/ProcessStubs.js'
import * as SaveStageDateCommand from './SaveStageDateCommand.js'

const running = SaveStageDateCommand.execute({
  actorId: fix.actorId,
  scope: process.scope,
  entry: process.dateEntry,
})

describe('saving a stage date', () => {
  it.effect('saves it and logs it', () => {
    const { journal, layer } = process.processWorld()

    return Effect.gen(function* () {
      yield* running

      expect(journal.entries).toContain(`activity save_stage_date ${process.dateId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect.each([
    { reason: 'an unknown record', options: { found: false }, error: 'ChamberRecordNotFound' },
  ])('refuses $reason', ({ options, error }) => {
    const { journal, layer } = process.processWorld(options)

    return Effect.gen(function* () {
      expect((yield* Effect.flip(running))._tag).toBe(error)
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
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
      yield* running

      expect(journal.entries).toContain(`save date changed ${changedAt}`)
    }).pipe(Effect.provide(layer))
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
      yield* SaveStageDateCommand.execute({
        actorId: fix.actorId,
        scope: { ...process.scope, districtChamberId: district },
        entry: process.dateEntry,
      })

      expect(journal.entries).toContain(`create date changed ${changedAt}`)
    }).pipe(Effect.provide(layer))
  })
})
