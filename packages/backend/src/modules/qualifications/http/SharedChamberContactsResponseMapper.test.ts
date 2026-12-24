import { describe, expect, it } from '@effect/vitest'
import { ChamberContacts as ChamberContactsResponse } from '@inzpro/api-contracts/modules/exam-calendar/responses'
import {
  ChamberOfficeId,
  ChamberWebsiteId,
  websiteKind,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { DateTime, Option, Schema } from 'effect'

import type { ChamberContacts } from '../domain/ChamberContact.js'
import * as SharedChamberContactsResponseMapper from './SharedChamberContactsResponseMapper.js'

const checkedAt = DateTime.makeUnsafe('2026-11-20T12:00:00.000Z')
const sent = '2026-11-20T12:00:00.000Z'

const chamber = {
  id: GeneralChamberId.make('0190a000-0000-7000-8000-000000000001'),
  name: 'Chamber',
  shortName: 'C',
}

const office = {
  id: ChamberOfficeId.make('0190a000-0000-7000-8000-000000000002'),
  name: 'Office',
  address: 'Address',
  isPrimary: true,
  sourceUrl: 'https://example.com',
}

const website: Omit<ChamberContacts['websites'][number], 'label' | 'checkedAt'> = {
  id: ChamberWebsiteId.make('0190a000-0000-7000-8000-000000000003'),
  url: 'https://example.com',
  kind: websiteKind,
  sourceUrl: 'https://example.com',
}

describe('SharedChamberContactsResponseMapper', () => {
  it('sends absent hours and labels as null and check dates as timestamps', () => {
    const response = SharedChamberContactsResponseMapper.toResponse({
      ...chamber,
      offices: [
        {
          ...office,
          openingHours: Option.none(),
          checkedAt,
          phones: [{ value: '1', label: Option.some('Reception') }],
          emails: [{ value: 'a@example.com', label: Option.none() }],
        },
      ],
      websites: [{ ...website, label: Option.none(), checkedAt }],
    })

    expect(response).toEqual({
      ...chamber,
      offices: [
        {
          ...office,
          openingHours: null,
          checkedAt: sent,
          phones: [{ value: '1', label: 'Reception' }],
          emails: [{ value: 'a@example.com', label: null }],
        },
      ],
      websites: [{ ...website, label: null, checkedAt: sent }],
    })
    expect(Schema.is(ChamberContactsResponse)(response)).toBe(true)
  })
})
