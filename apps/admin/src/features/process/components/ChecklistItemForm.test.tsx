// @vitest-environment jsdom
import type { ManagedChecklistItem } from '@inzpro/api-contracts/modules/admin-process/responses'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { chambersManagePermission } from '@inzpro/domain/common/permission'
import { ChecklistItemId } from '@inzpro/domain/modules/qualification-process/checklist'
import { expect, test, vi } from 'vitest'
import { press, staffPage } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { ChecklistItemForm } from './ChecklistItemForm'

const page = staffPage('chambers', '/chambers')

const item: ManagedChecklistItem = {
  id: ChecklistItemId.make('62000000-0000-7000-8000-000000000001'),
  text: 'Opłata',
  stageId: null,
  sortOrder: 1,
  carriesOver: true,
  published: true,
  sourceUrl: 'https://example.org',
  checkedAt: UtcIsoDateTime.make('2027-01-01T00:00:00.000Z'),
}

const save = vi.fn(() => Promise.resolve())

test('saves an item outside any stage', async () => {
  await page.render(
    () => (
      <ChecklistItemForm
        item={item}
        stages={[]}
        pending={false}
        save={save}
      />
    ),
    chambersManagePermission,
  )
  await press(m['records.save']())

  expect(save).toHaveBeenCalledWith({
    text: item.text,
    stageId: null,
    sortOrder: 1,
    carriesOver: true,
    published: true,
    sourceUrl: item.sourceUrl,
  })
})
