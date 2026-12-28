import { describe, expect, it } from '@effect/vitest'
import { ChamberOfficeId } from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { DateTime, Effect, Layer, Option } from 'effect'

import * as samples from '../testing/ChamberUpdateSamples.js'
import { officeEntry, officeId, owner } from '../testing/ContactStubs.js'
import * as process from '../testing/ProcessStubs.js'
import { ChamberRecords } from './ChamberRecords.js'
import { ManagedChamberReader } from './ports/ManagedChamberReader.js'
import { ManagedContactReader } from './ports/ManagedContactReader.js'
import { ManagedProcessReader } from './ports/ManagedProcessReader.js'

const checkedAt = DateTime.makeUnsafe(0)

const session = {
  id: process.scope.examSessionId,
  generalChamberId: process.chamberId,
  name: 'Sesja Wiosenna',
  writtenAt: checkedAt,
  isConfirmed: false,
  oralPlanningAt: checkedAt,
  selectionClosesAt: checkedAt,
  published: true,
  sourceUrl: 'https://example.org',
  checkedAt,
}

const layer = ChamberRecords.layer.pipe(
  Layer.provide(
    Layer.mergeAll(
      Layer.mock(ManagedChamberReader)({
        generalChambers: Effect.succeed([
          { id: process.chamberId, code: 'piib', shortName: 'PIIB' },
        ]),
        districtChambers: Effect.succeed([]),
        sessions: Effect.succeed([session]),
      }),
      Layer.mock(ManagedContactReader)({
        contacts: () =>
          Effect.succeed({
            offices: [{ ...officeEntry, id: officeId, checkedAt }],
            websites: [],
          }),
      }),
      Layer.mock(ManagedProcessReader)({
        process: () =>
          Effect.succeed({
            stages: [
              { ...process.stageEntry, id: process.stageId, code: process.stageCode, checkedAt },
            ],
            dates: [],
            checklistItems: [],
          }),
      }),
    ),
  ),
)

const read = (update: typeof samples.officeChange) =>
  ChamberRecords.use(chamberRecords => chamberRecords.read(update))

describe('reading the record a chamber update changes', () => {
  it.effect('returns the current values of an office', () =>
    Effect.gen(function* () {
      const record = yield* read(samples.officeChange)

      expect(record.chamber.shortName).toBe('PIIB')
      expect(record.current).toEqual(Option.some(samples.officeBefore))
    }).pipe(Effect.provide(layer)),
  )

  it.effect('has no current values for a new office', () =>
    Effect.gen(function* () {
      const record = yield* read({ ...samples.officeChange, officeId: Option.none() })

      expect(record.current).toEqual(Option.none())
    }).pipe(Effect.provide(layer)),
  )

  it.effect('refuses an office of another chamber', () =>
    Effect.gen(function* () {
      const unknown = ChamberOfficeId.make('52000000-0000-7000-8000-000000000009')

      const failure = yield* Effect.flip(
        read({ ...samples.officeChange, officeId: Option.some(unknown) }),
      )

      expect(failure._tag).toBe('ChamberRecordNotFound')
    }).pipe(Effect.provide(layer)),
  )

  it.effect('names a new stage date by its stage and session', () =>
    Effect.gen(function* () {
      const chamberRecords = yield* ChamberRecords

      const record = yield* chamberRecords.read({
        kind: 'stage_date',
        stageId: process.stageId,
        entry: { ...process.dateEntry, ...process.scope },
      })

      expect(record).toMatchObject({
        chamber: { id: owner.id },
        name: Option.some('Wniosek · Sesja Wiosenna'),
        current: Option.none(),
      })
    }).pipe(Effect.provide(layer)),
  )
})
