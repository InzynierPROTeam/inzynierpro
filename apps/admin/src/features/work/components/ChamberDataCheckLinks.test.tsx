import { Uuid } from '@inzpro/domain/common/id'
// @vitest-environment jsdom
import { chambersManagePermission } from '@inzpro/domain/common/permission'
import { expect, test } from 'vitest'
import { staffPage } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { ChamberDataCheckLinks } from './ChamberDataCheckLinks'

const page = staffPage('work', '/work')

const chamberId = Uuid.make('50000000-0000-7000-8000-000000000001')

test('leads to the contacts of the district chamber to check', async () => {
  await page.render(
    () => (
      <ChamberDataCheckLinks
        check={{ chamberType: 'district_chamber', chamberId, reason: 'stale_contacts' }}
      />
    ),
    chambersManagePermission,
  )

  expect(document.body.textContent).toContain(m['work.checkContacts']())
  expect(document.body.innerHTML).toContain(chamberId)
})

test('leads to the dates and sessions when dates are unconfirmed', async () => {
  await page.render(
    () => (
      <ChamberDataCheckLinks
        check={{ chamberType: 'general_chamber', chamberId, reason: 'unconfirmed_dates' }}
      />
    ),
    chambersManagePermission,
  )

  expect(document.body.textContent).toContain(m['work.checkStageDates']())
  expect(document.body.textContent).toContain(m['work.checkSessions']())
})
