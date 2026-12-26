// @vitest-environment jsdom
import { WorkConflict } from '@inzpro/api-contracts/modules/work-items/errors'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import {
  WorkItemId,
  type WorkStatus,
  workStatusDismissed,
  workStatusDone,
  workStatusOpen,
} from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { expect, test, vi } from 'vitest'
import { staffPage } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { ReferenceCheckDetailsSection } from './ReferenceCheckDetailsSection'

const id = WorkItemId.make('21000000-0000-7000-8000-000000000231')
const page = staffPage('work/$id', `/work/${id}`)

const renderWithoutCheck = async (status: WorkStatus) => {
  page.api.mockImplementation(async () =>
    Response.json(Schema.encodeSync(WorkConflict)(new WorkConflict()), { status: 409 }),
  )
  await page.render(
    () => <ReferenceCheckDetailsSection status={status} />,
    workItemsHandlePermission,
  )
}

test.each([workStatusDismissed, workStatusDone] as const)(
  'a closed check without its comparison says the compared draft was discarded: %s',
  async status => {
    await renderWithoutCheck(status)

    await vi.waitFor(() =>
      expect(document.body.textContent).toContain(m['work.referenceDiscarded']()),
    )
  },
)

test('a failure to read an active check stays an error', async () => {
  await renderWithoutCheck(workStatusOpen)

  await vi.waitFor(() => expect(document.body.textContent).toContain(m['errors.title']()))
  expect(document.body.textContent).not.toContain(m['work.referenceDiscarded']())
})
