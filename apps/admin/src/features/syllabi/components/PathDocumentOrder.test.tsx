// @vitest-environment jsdom
import { ScopedPath } from '@inzpro/api-contracts/modules/syllabi/responses'
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { expect, test } from 'vitest'
import { press, staffPage } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { PathDocumentOrder } from './PathDocumentOrder'

const page = staffPage('syllabi/paths', '/syllabi/paths')

const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000001')

const { documents } = Schema.decodeSync(ScopedPath)({
  documents: [
    { id: '20000000-0000-7000-8000-000000000001', abbreviation: 'PB', title: 'Building law' },
    { id: '20000000-0000-7000-8000-000000000002', abbreviation: 'WT', title: 'Conditions' },
  ],
  versions: [],
})

const Order = () => (
  <PathDocumentOrder
    pathId={pathId}
    documents={documents}
  />
)

test('moving a document up sends the whole new order of the path', async () => {
  await page.render(Order, sourcesManagePermission)
  await press(m['syllabi.moveUp']({ title: 'Conditions' }))

  expect(await page.sentPayload()).toEqual({
    documentIds: documents.map(document => document.id).toReversed(),
  })
})
