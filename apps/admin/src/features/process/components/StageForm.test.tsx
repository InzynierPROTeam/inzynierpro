// @vitest-environment jsdom
import { chambersManagePermission } from '@inzpro/domain/common/permission'
import { expect, test, vi } from 'vitest'
import { press, staffPage } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { StageForm } from './StageForm'

const page = staffPage('chambers', '/chambers')

const save = vi.fn(() => Promise.resolve())

test('opens an empty form for a new stage with the suggested order', async () => {
  await page.render(
    () => (
      <StageForm
        defaultOrder={9}
        pending={false}
        save={save}
      />
    ),
    chambersManagePermission,
  )
  await press(m['records.save']())

  expect(document.body.textContent).toContain(m['process.codeInvalid']())
  expect([...document.querySelectorAll('input')].map(input => input.value)).toContain('9')
  expect(save).not.toHaveBeenCalled()
})
