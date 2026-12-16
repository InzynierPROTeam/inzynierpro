// @vitest-environment jsdom
import {
  sourcesManagePermission,
  workItemsHandlePermission,
} from '@inzpro/domain/common/permission'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { adminSourcesKeys } from '@inzpro/queries/modules/admin-sources/keys'
import { act } from 'react'
import { expect, test, vi } from 'vitest'
import { staffPage, userId } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { EliBuildStatus } from './EliBuildStatus'

const buildId = EliBuildId.make('21000000-0000-7000-8000-000000000001')
const editionId = DocumentEditionId.make('21000000-0000-7000-8000-000000000002')
const identifier = 'DU/2024/725'
const page = staffPage('sources/add-eli', `/sources/add-eli?buildId=${buildId}`)
const key = adminSourcesKeys.getEliBuild(userId, { params: { buildId } })

test('polling a queued build opens its completed report and edition', async () => {
  page.preload(key, { id: buildId, identifier, status: 'queued' })
  page.api.mockImplementation(async () =>
    Response.json({
      id: buildId,
      identifier,
      status: 'succeeded',
      editionId,
      report: { unitCount: 1, pdfArticleCount: null, warnings: [], comparison: null },
    }),
  )

  await page.render(EliBuildStatus, sourcesManagePermission)
  expect(document.body.textContent).toContain(m['sources.eliPending']({ identifier }))

  await act(async () => {
    await vi.waitFor(() => expect(page.api).toHaveBeenCalled(), { timeout: 4_000 })
  })

  await vi.waitFor(() =>
    expect(document.body.textContent).toContain(m['sources.eliSuccess']({ identifier })),
  )
  expect(
    Array.from(document.querySelectorAll('a')).some(
      link => link.textContent === m['sources.eliOpenDraft'](),
    ),
  ).toBe(true)
})

test('links the finished build to the work queue for a reviewer', async () => {
  page.preload(key, {
    id: buildId,
    identifier,
    status: 'succeeded',
    editionId,
    report: { unitCount: 1, pdfArticleCount: null, warnings: [], comparison: null },
  })

  await page.render(EliBuildStatus, sourcesManagePermission, workItemsHandlePermission)

  const review = [...document.querySelectorAll('a')].find(
    link => link.textContent === m['work.edition_review'](),
  )

  expect(review?.search).toContain(`sourceId=${buildId}`)
})

test('a failed build offers a link back to the import form', async () => {
  page.preload(key, { id: buildId, identifier, status: 'failed' })

  await page.render(EliBuildStatus, sourcesManagePermission)

  expect(document.querySelector('[role="alert"]')?.textContent).toContain(
    m['sources.eliFailure']({ identifier }),
  )
  expect(
    Array.from(document.querySelectorAll('a')).some(
      link => link.textContent === m['common.tryAgain'](),
    ),
  ).toBe(true)
})
