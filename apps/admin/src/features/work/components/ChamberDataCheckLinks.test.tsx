import { Uuid } from '@inzpro/domain/common/id'
// @vitest-environment jsdom
import { chambersManagePermission } from '@inzpro/domain/common/permission'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { expect, test } from 'vitest'
import { staffPage } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { ChamberDataCheckLinks } from './ChamberDataCheckLinks'

const page = staffPage('work', '/work')

const chamberId = Uuid.make('50000000-0000-7000-8000-000000000001')

const examSessionId = ExamSessionId.make('60000000-0000-7000-8000-000000000001')

test('leads to the contacts of the district chamber to check', async () => {
  await page.render(
    () => (
      <ChamberDataCheckLinks
        check={{
          chamberType: 'district_chamber',
          chamberId,
          reason: 'stale_contacts',
          examSessionId: null,
        }}
      />
    ),
    chambersManagePermission,
  )

  expect(document.body.textContent).toContain(m['work.checkContacts']())
  expect(document.body.innerHTML).toContain(chamberId)
})

test('leads to the dates and the session when dates are unconfirmed', async () => {
  await page.render(
    () => (
      <ChamberDataCheckLinks
        check={{
          chamberType: 'general_chamber',
          chamberId,
          reason: 'unconfirmed_dates',
          examSessionId,
        }}
      />
    ),
    chambersManagePermission,
  )

  expect(document.body.textContent).toContain(m['work.checkStageDates']())
  expect(document.body.textContent).toContain(m['work.checkSession']())
  expect(document.body.innerHTML).toContain(examSessionId)
})
