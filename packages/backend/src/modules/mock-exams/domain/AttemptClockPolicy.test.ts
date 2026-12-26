import { describe, expect, it } from '@effect/vitest'
import { DateTime, Duration, Schema } from 'effect'

import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as AttemptClockPolicy from './AttemptClockPolicy.js'
import { MockExamAttempt } from './MockExamAttempt.js'

const lastInstant = DateTime.subtractDuration(AttemptFixtures.minutesIn(10), '1 millis')

const Seconds = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 3600 }))

const afterPauses = (
  pauses: ReadonlyArray<{ readonly worked: number; readonly paused: number }>,
) => {
  let now = AttemptFixtures.startedAt

  const closedPauses = pauses.map(({ worked, paused }) => {
    const from = DateTime.add(now, { seconds: worked })
    now = DateTime.add(from, { seconds: paused })

    return { pausedAt: from, endedAt: now }
  })

  return MockExamAttempt.cases.InProgress.make({ ...AttemptFixtures.attemptFields, closedPauses })
}

describe('AttemptClockPolicy', () => {
  it('is due from the very moment of the deadline', () => {
    expect(AttemptClockPolicy.isDue(AttemptFixtures.inProgress, lastInstant)).toBe(false)
    expect(
      AttemptClockPolicy.isDue(AttemptFixtures.inProgress, AttemptFixtures.minutesIn(10)),
    ).toBe(true)
  })

  it('is never due while paused or after it ended', () => {
    expect(
      AttemptClockPolicy.isDue(AttemptFixtures.pausedAt(2), AttemptFixtures.minutesIn(60)),
    ).toBe(false)
    expect(AttemptClockPolicy.isDue(AttemptFixtures.finished, AttemptFixtures.minutesIn(60))).toBe(
      false,
    )
  })

  it('moves the deadline along with the time while paused', () => {
    expect(
      AttemptClockPolicy.deadlineOf(AttemptFixtures.pausedAt(4), AttemptFixtures.minutesIn(30)),
    ).toEqual(AttemptFixtures.minutesIn(36))
  })

  it.prop(
    'gives back exactly the paused time and counts only whole seconds of it',
    [Schema.Array(Schema.Struct({ worked: Seconds, paused: Seconds }))],
    ([pauses]) => {
      const attempt = afterPauses(pauses)
      const paused = pauses.reduce((total, pause) => total + pause.paused, 0)

      expect(AttemptClockPolicy.deadlineOf(attempt, AttemptFixtures.startedAt)).toEqual(
        DateTime.add(AttemptFixtures.minutesIn(10), { seconds: paused }),
      )
      expect(AttemptClockPolicy.pausesOf(attempt)).toEqual({
        pauseCount: pauses.length,
        pauseSeconds: paused,
      })
    },
  )

  it('excludes the pauses from the active time of a finished attempt', () => {
    const attempt = {
      ...AttemptFixtures.finished,
      closedPauses: [
        { pausedAt: AttemptFixtures.minutesIn(1), endedAt: AttemptFixtures.minutesIn(3) },
      ],
    }

    expect(AttemptClockPolicy.activeSecondsOf(attempt)).toBe(
      Duration.toSeconds(Duration.minutes(2)),
    )
  })

  it('does not round a started second up', () => {
    const pausedAt = AttemptFixtures.minutesIn(1)

    const attempt = {
      ...AttemptFixtures.finished,
      finishedAt: DateTime.add(AttemptFixtures.startedAt, { seconds: 120, milliseconds: 900 }),
      closedPauses: [{ pausedAt, endedAt: DateTime.add(pausedAt, { milliseconds: 1700 }) }],
    }

    expect(AttemptClockPolicy.pausesOf(attempt).pauseSeconds).toBe(1)
    expect(AttemptClockPolicy.activeSecondsOf(attempt)).toBe(119)
  })
})
