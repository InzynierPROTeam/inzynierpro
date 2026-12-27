import { describe, expect, it } from '@effect/vitest'
import { Option } from 'effect'
import * as samples from '~backend/modules/qualifications/testing/ChamberUpdateSamples.js'

import * as ChamberUpdateResponseMapper from './ChamberUpdateResponseMapper.js'

describe('the response of a proposed chamber update', () => {
  it('sends the change and the replaced values in the form of the admin forms', () => {
    const response = ChamberUpdateResponseMapper.toResponse({
      recordName: Option.some('Biuro'),
      authorName: Option.none(),
      createdAt: samples.createdAt,
      change: samples.officeChange,
      before: Option.none(),
      isOutdated: false,
    })

    expect(response).toMatchObject({
      recordName: 'Biuro',
      authorName: null,
      createdAt: '2027-01-01T00:00:00.000Z',
      before: null,
      change: {
        officeId: Option.getOrThrow(samples.officeChange.officeId),
        entry: { openingHours: null },
      },
    })
  })
})
