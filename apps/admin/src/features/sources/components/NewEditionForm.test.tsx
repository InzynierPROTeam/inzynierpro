// @vitest-environment jsdom
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { expect, test } from 'vitest'
import { staffPage, press } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { NewEditionForm } from './NewEditionForm'

const page = staffPage(
  'sources/$documentId_/editions/add',
  '/sources/20000000-0000-7000-8000-000000000001/editions/add',
)

test('a new edition cannot be saved without its required fields', async () => {
  await page.render(NewEditionForm, sourcesManagePermission)
  await press(m['sources.saveEdition']())
  expect(document.querySelector('input[aria-invalid=true]')).toBeTruthy()
  expect(document.querySelector('[role=checkbox]')?.hasAttribute('data-disabled')).toBe(true)
  expect(page.api).not.toHaveBeenCalled()
})
