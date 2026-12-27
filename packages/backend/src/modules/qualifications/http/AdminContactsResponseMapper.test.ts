import { describe, expect, it } from '@effect/vitest'
import { DateTime, Option } from 'effect'

import * as contacts from '../testing/ContactStubs.js'
import * as AdminContactsResponseMapper from './AdminContactsResponseMapper.js'

const checkedAt = DateTime.makeUnsafe('2027-01-01T00:00:00.000Z')

describe('contact responses', () => {
  it('writes absent values as null and dates as ISO', () => {
    const { offices } = AdminContactsResponseMapper.toContactsResponse({
      offices: [{ ...contacts.officeEntry, id: contacts.officeId, checkedAt }],
      websites: [],
    })

    expect(offices).toMatchObject([{ openingHours: null, checkedAt: '2027-01-01T00:00:00.000Z' }])
  })

  it('keeps the label of a phone', () => {
    const { offices } = AdminContactsResponseMapper.toContactsResponse({
      offices: [
        {
          ...contacts.officeEntry,
          phones: [{ value: '123', label: Option.some('Sekretariat') }],
          id: contacts.officeId,
          checkedAt,
        },
      ],
      websites: [],
    })

    expect(offices[0]?.phones).toEqual([{ value: '123', label: 'Sekretariat' }])
  })
})
