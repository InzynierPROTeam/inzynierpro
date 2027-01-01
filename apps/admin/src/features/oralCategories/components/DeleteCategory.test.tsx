// @vitest-environment jsdom
import { ManagedOralCategories } from '@inzpro/api-contracts/modules/oral-categories/responses'
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { Schema } from 'effect'
import { expect, test } from 'vitest'
import { button, staffPage } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { DeleteCategory } from './DeleteCategory'

const page = staffPage('oral-categories', '/oral-categories')

const {
  categories: [category],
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
      questionCount: 2,
      paths: [],
    },
  ],
  paths: [],
})

const Delete = () => <DeleteCategory category={category!} />

test('a category with questions cannot be deleted', async () => {
  await page.render(Delete, sourcesManagePermission)

  expect(button(m['oralCategories.delete']())).toBeUndefined()
  expect(document.body.textContent).toContain(m['oralCategories.cannotDelete']())
})
