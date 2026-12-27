// @vitest-environment jsdom
import type { ManagedOffice } from '@inzpro/api-contracts/modules/admin-contacts/responses'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { chambersManagePermission } from '@inzpro/domain/common/permission'
import { ChamberOfficeId } from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { expect, test, vi } from 'vitest'
import { press, staffPage } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { OfficeForm } from './OfficeForm'

const page = staffPage('chambers', '/chambers')

const entry: Omit<ManagedOffice, 'id' | 'checkedAt'> = {
  name: 'Biuro',
  address: 'ul. Prosta 1',
  openingHours: null,
  sortOrder: 1,
  sourceUrl: 'https://example.org',
  isPrimary: true,
  published: true,
  phones: [{ value: '123', label: null }],
  emails: [{ value: 'biuro@example.org', label: 'Sekretariat' }],
}

const office: ManagedOffice = {
  ...entry,
  id: ChamberOfficeId.make('52000000-0000-7000-8000-000000000001'),
  checkedAt: UtcIsoDateTime.make('2027-01-01T00:00:00.000Z'),
}

const save = vi.fn(() => Promise.resolve())

const submit = async (values: ManagedOffice) => {
  await page.render(
    () => (
      <OfficeForm
        office={values}
        pending={false}
        save={save}
      />
    ),
    chambersManagePermission,
  )
  await press(m['contacts.save']())
}

test('saves an office with its source', async () => {
  await submit(office)

  expect(save).toHaveBeenCalledWith(entry)
})

test('saves nothing without a source or with a broken e-mail', async () => {
  await submit({ ...office, sourceUrl: '', emails: [{ value: 'biuro', label: null }] })

  expect(save).not.toHaveBeenCalled()
  expect(document.body.textContent).toContain(m['contacts.urlInvalid']())
  expect(document.body.textContent).toContain(m['contacts.emailInvalid']())
})
