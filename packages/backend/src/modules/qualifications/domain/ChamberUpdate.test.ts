import { describe, expect, it } from '@effect/vitest'
import { Effect, Schema } from 'effect'

import { ChamberUpdate, isSameChamberUpdate } from './ChamberUpdate.js'

const session = {
  kind: 'exam_session',
  sessionId: '90000000-0000-7000-8000-000000000001',
  entry: {
    name: 'Sesja Wiosenna',
    writtenAt: '2027-05-28T09:00:00.000Z',
    isConfirmed: false,
    oralPlanningAt: '2027-06-01T09:00:00.000Z',
    selectionClosesAt: '2027-07-01T09:00:00.000Z',
    published: true,
    sourceUrl: 'https://example.org',
  },
} as const

const decode = Schema.decodeEffect(ChamberUpdate)

describe('a chamber update', () => {
  it.effect('keeps its values through storage', () =>
    Effect.gen(function* () {
      const update = yield* decode(session)

      expect(yield* Schema.encodeEffect(ChamberUpdate)(update)).toEqual(session)
    }),
  )

  it.effect('compares the values of two records', () =>
    Effect.gen(function* () {
      const update = yield* decode(session)

      const confirmed = yield* decode({
        ...session,
        entry: { ...session.entry, isConfirmed: true },
      })

      expect(isSameChamberUpdate(update, yield* decode(session))).toBe(true)
      expect(isSameChamberUpdate(update, confirmed)).toBe(false)
    }),
  )
})
