// @vitest-environment jsdom
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { adminSourcesKeys } from '@inzpro/queries/modules/admin-sources/keys'
import React from 'react'
import { expect, test } from 'vitest'
import { staffPage, userId } from '~admin/features/content/test/RouteHarness'

import { doc, documentId, query, meta } from '../test/documents'
import { DocumentsTable } from './DocumentsTable'

const page = staffPage('sources/', '/sources/')

test('the document title links to its editable details', async () => {
  page.preload(adminSourcesKeys.listDocuments(userId, { query }), { data: [doc], meta })
  await page.render(() => <DocumentsTable />, sourcesManagePermission)
  expect(document.querySelector('tbody a')?.getAttribute('href')).toContain(documentId)
  expect(document.body.textContent).toContain(doc.title)
})
