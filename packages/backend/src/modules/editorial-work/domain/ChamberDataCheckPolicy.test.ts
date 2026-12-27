import { describe, expect, it } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'

import * as ChamberDataCheckPolicy from './ChamberDataCheckPolicy.js'

const subject = {
  chamberType: 'general_chamber' as const,
  chamberId: Uuid.make('50000000-0000-7000-8000-000000000001'),
  reason: 'stale_contacts' as const,
}

const finding = { ...subject, title: 'PIIB: kontakty' }

const check = { ...subject, itemId: WorkItemId.make('70000000-0000-7000-8000-000000000001') }

describe('reconcileChamberData', () => {
  it('opens one item per chamber and reason', () => {
    const other = { ...finding, reason: 'missing_stage_dates' as const }

    expect(ChamberDataCheckPolicy.reconcileChamberData([check], [finding, other])).toEqual({
      toOpen: [other],
      toClose: [],
    })
  })

  it('closes an item whose condition no longer holds', () => {
    expect(ChamberDataCheckPolicy.reconcileChamberData([check], [])).toEqual({
      toOpen: [],
      toClose: [check],
    })
  })
})
