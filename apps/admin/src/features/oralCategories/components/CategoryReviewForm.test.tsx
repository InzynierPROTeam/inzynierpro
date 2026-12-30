// @vitest-environment jsdom
import { Uuid } from '@inzpro/domain/common/id'
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { expect, test } from 'vitest'
import { press, staffPage } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { CategoryReviewForm } from './CategoryReviewForm'

const page = staffPage('oral-categories', '/oral-categories')
const id = Uuid.make('81000000-0000-7000-8000-000000000001')
const first = Uuid.make('82000000-0000-7000-8000-000000000001')
const second = Uuid.make('82000000-0000-7000-8000-000000000002')

const children = [
  { id: first, categoryId: id, name: 'Wymiary' },
  { id: second, categoryId: id, name: 'Materiały' },
]

const Form = () => (
  <CategoryReviewForm
    id={id}
    catalogue={{ categories: [], paths: [] }}
    review={{ roots: [], children, mappings: null }}
  />
)

test('warns about new small children and submits the reviewed order', async () => {
  await page.render(Form, sourcesManagePermission)
  expect(document.body.textContent).toContain(m['oralCategories.warning']())
  await press(m['oralCategories.moveUp']({ name: 'Materiały' }))
  await press(m['oralCategories.approve']())
  expect(await page.sentPayload()).toEqual({
    roots: [],
    children: [
      { id: second, name: 'Materiały', targetId: null },
      { id: first, name: 'Wymiary', targetId: null },
    ],
  })
})
