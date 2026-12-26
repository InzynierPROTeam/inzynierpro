// @vitest-environment jsdom
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { expect, test } from 'vitest'
import { press, staffPage } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { detailsOfList } from '../test/editions'
import { InterpretationForm } from './InterpretationForm'

const page = staffPage('syllabi', '/syllabi')

const Form = () => (
  <InterpretationForm
    details={detailsOfList}
    paths={[]}
  />
)

test('an item without its citation and paths is marked and nothing is saved', async () => {
  await page.render(Form, sourcesManagePermission)
  await press(m['syllabi.addItem']())
  await press(m['syllabi.saveInterpretation']())

  expect(document.body.textContent).toContain(m['syllabi.titleRequired']())
  expect(page.api).not.toHaveBeenCalled()
})
