import { describe, expect, it } from '@effect/vitest'
import { DateTime, Option } from 'effect'

import * as StageDatePolicy from './StageDatePolicy.js'

const may = DateTime.makeUnsafe('2027-05-01T00:00:00.000Z')
const june = DateTime.makeUnsafe('2027-06-01T00:00:00.000Z')

const date = { startsAt: may, endsAt: Option.none<DateTime.Utc>(), isConfirmed: false }

describe('a changed stage date', () => {
  it.each([
    { change: 'a moved start', after: { ...date, startsAt: june } },
    { change: 'a new end', after: { ...date, endsAt: Option.some(june) } },
    { change: 'a confirmation', after: { ...date, isConfirmed: true } },
  ])('includes $change', ({ after }) => {
    expect(StageDatePolicy.changesStageDate(date, after)).toBe(true)
  })

  it('ignores the same values', () => {
    expect(StageDatePolicy.changesStageDate(date, { ...date })).toBe(false)
  })
})
