// @vitest-environment jsdom
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { expect, test } from 'vitest'
import { press, staffPage } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { EliBuildForm } from './EliBuildForm'

const page = staffPage('sources/add-eli', '/sources/add-eli')

test('a source manager must enter a valid ELI identifier before starting the import', async () => {
  await page.render(EliBuildForm, sourcesManagePermission)
  await press(m['sources.eliStart']())
  expect(document.querySelector('input[aria-invalid=true]')).toBeTruthy()
  expect(document.body.textContent).toContain(m['sources.eliInvalid']())
  expect(page.api).not.toHaveBeenCalled()
})
