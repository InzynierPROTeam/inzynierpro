// @vitest-environment jsdom
import { SourceEdition } from '@inzpro/api-contracts/modules/learning-content/responses'
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { adminSourcesKeys } from '@inzpro/queries/modules/admin-sources/keys'
import { Schema } from 'effect'
import { expect, test, vi } from 'vitest'
import { dialog, press, staffPage, userId } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { DiscardEdition } from './DiscardEdition'

const editionId = DocumentEditionId.make('21000000-0000-7000-8000-000000000001')
const page = staffPage('sources/editions/$editionId', '/sources/editions/' + editionId)
const key = adminSourcesKeys.getEdition(userId, { params: { editionId } })

const draft = Schema.decodeSync(SourceEdition)({
  id: editionId,
  documentId: '20000000-0000-7000-8000-000000000001',
  label: 'Projekt',
  publishedAt: null,
  effectiveFrom: '2024-05-15T22:00:00.000Z',
  stateDate: null,
  externalUrl: 'https://example.org/',
  baseText: null,
  amendingProvisions: [],
  textKind: 'original',
  availability: 'metadata_only',
  downloadable: false,
  reviewBuildId: null,
  pdf: null,
  pdfAssetId: null,
})

const renderDiscard = async (edition = draft) => {
  page.preload(key, edition)
  await page.render(
    () => (
      <DiscardEdition
        edition={edition}
        disabled={false}
      />
    ),
    sourcesManagePermission,
  )
  await press(m['sources.discardEdition']())
}

test('discarding waits for a confirmation', async () => {
  await renderDiscard()
  expect(dialog().textContent).toContain(m['sources.discardEditionDescription']())
  await press(m['common.cancel'](), dialog())
  expect(page.api).not.toHaveBeenCalled()
})

test('a confirmed discard deletes the draft and forgets it', async () => {
  page.api.mockImplementation(() => Promise.resolve(Response.json({ id: editionId })))
  await renderDiscard()
  await press(m['sources.discardEdition'](), dialog())
  await vi.waitFor(() => expect(page.isInvalidated(key)).toBeUndefined())
  expect(
    page.api.mock.calls.some(
      ([url, init]) => init?.method === 'DELETE' && String(url).endsWith('/editions/' + editionId),
    ),
  ).toBe(true)
})

test('a draft built from ELI warns that its review closes', async () => {
  await renderDiscard({ ...draft, reviewBuildId: EliBuildId.make(editionId) })
  expect(dialog().textContent).toContain(m['sources.discardBuiltEditionDescription']())
})
