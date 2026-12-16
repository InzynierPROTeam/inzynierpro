import { PageNumber } from '@inzpro/domain/common/pagination'
// @vitest-environment jsdom
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { adminSourcesKeys } from '@inzpro/queries/modules/admin-sources/keys'
import { act } from 'react'
import { expect, test } from 'vitest'
import { staffPage, userId } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { sourcePage } from '../utils'
import { RelocationsTable } from './RelocationsTable'

const editionId = DocumentEditionId.make('21000000-0000-7000-8000-000000000001')
const page = staffPage('sources/editions/$editionId/', '/sources/editions/' + editionId + '/')

test('the relocation history can advance to the next page', async () => {
  const preload = (number: number, reason: string) => {
    const query = sourcePage({ page: PageNumber.make(number) })
    page.preload(adminSourcesKeys.listRelocations(userId, { params: { editionId }, query }), {
      data: [{ fromAddress: 'art:1', toAddress: 'art:2', reason }],
      meta: { ...query, offset: (number - 1) * query.limit, total: query.limit + 1 },
    })
  }

  preload(1, 'Pierwsza zmiana')
  preload(2, 'Druga zmiana')
  await page.render(RelocationsTable, sourcesManagePermission)
  expect(document.body.textContent).toContain('Pierwsza zmiana')

  const next = document.querySelector<HTMLButtonElement>(
    'button[aria-label="' + m['table.nextPage']() + '"]',
  )

  await act(async () => next?.click())
  expect(document.body.textContent).toContain('Druga zmiana')
})
