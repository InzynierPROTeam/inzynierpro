// @vitest-environment jsdom
import { ManagedOralCategories } from '@inzpro/api-contracts/modules/oral-categories/responses'
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { expect, test } from 'vitest'
import { press, staffPage } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { PathCategoryOrder } from './PathCategoryOrder'

const page = staffPage('oral-categories', '/oral-categories')

const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000001')

const category = (number: number, name: string, position: number) => ({
  id: `30000000-0000-7000-8000-00000000000${number}`,
  name,
  description: null,
  kind: 'topic' as const,
  documentId: null,
  documentTitle: null,
  children: [],
  questionCount: 0,
  paths: [{ pathId, position }],
})

const { categories } = Schema.decodeSync(ManagedOralCategories)({
  categories: [category(1, 'Geodesy', 2), category(2, 'Building law', 1)],
  paths: [],
})

const Order = () => (
  <PathCategoryOrder
    pathId={pathId}
    categories={categories}
  />
)

test('moving a category up sends the whole new order of the path', async () => {
  await page.render(Order, sourcesManagePermission)
  await press(m['oralCategories.moveUp']({ name: 'Geodesy' }))

  expect(await page.sentPayload()).toEqual({
    categoryIds: categories.map(({ id }) => id),
  })
})
