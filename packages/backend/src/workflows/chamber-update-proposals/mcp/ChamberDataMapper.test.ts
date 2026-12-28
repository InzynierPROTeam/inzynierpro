import { describe, expect, it } from '@effect/vitest'
import { DateTime } from 'effect'
import * as samples from '~backend/modules/qualifications/testing/ChamberUpdateSamples.js'
import { officeEntry, officeId } from '~backend/modules/qualifications/testing/ContactStubs.js'

import * as ChamberDataMapper from './ChamberDataMapper.js'

const chamber = samples.generalOwner

describe('chamber data for an AI client', () => {
  it('gives each record in the form a proposal takes it back', () => {
    const { offices } = ChamberDataMapper.toDetails(chamber, {
      contacts: {
        offices: [{ ...officeEntry, id: officeId, checkedAt: DateTime.makeUnsafe(0) }],
        websites: [],
      },
      process: { stages: [], dates: [], checklistItems: [] },
      sessions: [],
    })

    expect(offices.map(ChamberDataMapper.toChange)).toMatchObject([
      { kind: 'office', owner: chamber, entry: officeEntry },
    ])
  })
})
