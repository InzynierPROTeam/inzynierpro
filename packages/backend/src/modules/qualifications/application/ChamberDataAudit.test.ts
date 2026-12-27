import { describe, expect, it } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { DateTime, Effect, Layer } from 'effect'
import { TestClock } from 'effect/testing'

import { ChamberDataAudit } from './ChamberDataAudit.js'
import { ChamberDataReader } from './ports/ChamberDataReader.js'

const contacts = {
  chamberType: 'general_chamber' as const,
  chamberId: Uuid.make('50000000-0000-7000-8000-000000000001'),
  shortName: 'PIIB',
  oldestCheckedAt: DateTime.makeUnsafe(0),
}

const layer = ChamberDataAudit.layer.pipe(
  Layer.provide(
    Layer.mock(ChamberDataReader, {
      facts: () => Effect.succeed({ contacts: [contacts], sessions: [] }),
    }),
  ),
)

describe('ChamberDataAudit', () => {
  it.effect('judges the data by the current day', () =>
    Effect.gen(function* () {
      const chamberDataAudit = yield* ChamberDataAudit
      const before = yield* chamberDataAudit.problems

      yield* TestClock.adjust('181 days')

      expect(before).toEqual([])
      expect(yield* chamberDataAudit.problems).toMatchObject([
        { title: 'PIIB: kontakty niesprawdzone od 180 dni' },
      ])
    }).pipe(Effect.provide(layer)),
  )
})
