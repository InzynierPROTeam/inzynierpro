// @vitest-environment jsdom
import { ManagedOralCategories } from '@inzpro/api-contracts/modules/oral-categories/responses'
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { Schema } from 'effect'
import { act } from 'react'
import { expect, test } from 'vitest'
import { press, staffPage } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { CategoryPathsForm } from './CategoryPathsForm'

const page = staffPage('oral-categories', '/oral-categories')

const {
  categories: [category],
  paths,
} = Schema.decodeSync(ManagedOralCategories)({
  categories: [
    {
      id: '30000000-0000-7000-8000-000000000001',
      name: 'Geodesy',
      description: null,
      kind: 'topic',
      documentId: null,
      documentTitle: null,
      children: [],
      questionCount: 0,
      paths: [{ pathId: '10000000-0000-7000-8000-000000000001', position: 1 }],
    },
  ],
  paths: [
    {
      id: '10000000-0000-7000-8000-000000000001',
      name: 'Road design',
      specialization: { code: 'inzynieryjna-drogowa', name: 'Road', description: null },
      kind: { code: 'projektowanie', name: 'Road design' },
      scope: { code: 'bez-ograniczen', name: 'Unlimited' },
    },
    {
      id: '10000000-0000-7000-8000-000000000002',
      name: 'Road works',
      specialization: { code: 'inzynieryjna-drogowa', name: 'Road', description: null },
      kind: { code: 'kierowanie', name: 'Road works' },
      scope: { code: 'bez-ograniczen', name: 'Unlimited' },
    },
  ],
})

const Form = () => (
  <CategoryPathsForm
    category={category!}
    paths={paths}
  />
)

test('saving sends every chosen path of the category', async () => {
  await page.render(Form, sourcesManagePermission)

  const allPaths = document.querySelector<HTMLElement>('[data-slot="tree-checkbox"]')

  await act(async () => allPaths?.click())
  await press(m['oralCategories.savePaths']())

  const pathIds: unknown = expect.arrayContaining(paths.map(path => path.id))
  expect(await page.sentPayload()).toEqual({
    pathIds,
  })
})
