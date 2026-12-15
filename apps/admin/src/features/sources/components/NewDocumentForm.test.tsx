// @vitest-environment jsdom
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { expect, test } from 'vitest'
import { staffPage, press } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { NewDocumentForm } from './NewDocumentForm'

const page = staffPage('sources/add', '/sources/add')

test('a new document cannot be saved without its required fields', async () => {
  await page.render(NewDocumentForm, sourcesManagePermission)
  await press(m['sources.save']())
  expect(document.querySelector('input[aria-invalid=true]')).toBeTruthy()
  expect(document.body.textContent).toContain(m['sources.required']())
  expect(page.api).not.toHaveBeenCalled()
})
