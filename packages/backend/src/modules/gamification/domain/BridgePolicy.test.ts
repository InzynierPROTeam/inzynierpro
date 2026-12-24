import { describe, expect, it } from '@effect/vitest'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { BridgeCount } from '@inzpro/domain/modules/streak/streak'
import { DateTime, Schema } from 'effect'
import { LearningRoundNumber } from '~backend/modules/learning/public.js'

import * as BridgePolicy from './BridgePolicy.js'

const pathId = QualificationPathId.make('0190a000-0000-7000-8000-000000000001')
const lateEvening = DateTime.makeUnsafe('2026-11-13T23:30:00.000Z')
const studyDay = DateTime.makeUnsafe('2026-11-13T23:00:00.000Z')

const Held = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 5 }))

describe('BridgePolicy', () => {
  it.each([
    [4, 1, 1],
    [5, 1, 0],
    [2, 5, 3],
    [0, 5, 5],
  ])('grants a holder of %i asking for %i: %i', (held, requested, granted) => {
    expect(BridgePolicy.grantedBridges(BridgeCount.make(held), BridgeCount.make(requested))).toBe(
      granted,
    )
  })

  it.prop('never fills past five', [Held, Held], ([held, requested]) => {
    const granted = BridgePolicy.grantedBridges(BridgeCount.make(held), BridgeCount.make(requested))

    expect(held + granted).toBe(Math.min(5, held + requested))
  })

  it('keys each grant so that it happens once', () => {
    expect([
      BridgePolicy.streakMilestoneBridgeOf(studyDay),
      BridgePolicy.passedMockExamBridgeOf(lateEvening),
      BridgePolicy.completedRoundBridgeOf(
        pathId,
        'written',
        LearningRoundNumber.make(2),
        lateEvening,
      ),
      BridgePolicy.missedDayBridgeOf(studyDay),
    ]).toEqual([
      {
        key: 'streak:2026-11-13T23:00:00.000Z',
        reason: 'streak_milestone',
        studyDay,
        bridgeCount: 1,
      },
      {
        key: 'exam-pass:2026-11-13T23:00:00.000Z',
        reason: 'passed_mock_exam',
        studyDay,
        bridgeCount: 1,
      },
      { key: `round:${pathId}:written:2`, reason: 'completed_round', studyDay, bridgeCount: 5 },
      { key: 'use:2026-11-13T23:00:00.000Z', reason: 'missed_day', studyDay, bridgeChange: -1 },
    ])
  })
})
