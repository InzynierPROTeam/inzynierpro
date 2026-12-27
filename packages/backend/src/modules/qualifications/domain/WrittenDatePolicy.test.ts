import { describe, expect, it } from '@effect/vitest'
import { DateTime } from 'effect'

import * as WrittenDatePolicy from './WrittenDatePolicy.js'

const spring = DateTime.makeUnsafe('2027-05-21T09:00:00.000Z')
const sameDay = DateTime.makeUnsafe('2027-05-21T11:00:00.000Z')
const later = DateTime.makeUnsafe('2027-05-28T09:00:00.000Z')

const date = (writtenAt: DateTime.Utc, isConfirmed: boolean) => ({ writtenAt, isConfirmed })

describe('announcing a written exam date', () => {
  it.each([
    { change: 'a moved date', before: date(spring, true), after: date(later, true) },
    { change: 'a moved unconfirmed date', before: date(spring, false), after: date(later, false) },
    { change: 'a confirmed date', before: date(spring, false), after: date(spring, true) },
  ])('announces $change', ({ before, after }) => {
    expect(WrittenDatePolicy.announcesWrittenDate(before, after)).toBe(true)
  })

  it.each([
    { change: 'an unchanged date', before: date(spring, true), after: date(spring, true) },
    { change: 'a corrected hour', before: date(spring, true), after: date(sameDay, true) },
    { change: 'a withdrawn confirmation', before: date(spring, true), after: date(spring, false) },
  ])('stays silent about $change', ({ before, after }) => {
    expect(WrittenDatePolicy.announcesWrittenDate(before, after)).toBe(false)
  })
})
