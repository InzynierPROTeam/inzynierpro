// @vitest-environment jsdom
import { PublicationBatch } from '@inzpro/api-contracts/modules/publication-batches/responses'
import type { WrittenQuestionDetails } from '@inzpro/api-contracts/modules/written-content/responses'
import { contentPublishPermission } from '@inzpro/domain/common/permission'
import { Schema } from 'effect'
import React, { act } from 'react'
import { expect, test } from 'vitest'
import { staffPage, press } from '~admin/features/content/test/RouteHarness'
import {
  encodedRevision,
  publishedRevisionId,
} from '~admin/features/writtenContent/test/QuestionRouteHarness'

import { PublicationBatchForm } from './PublicationBatchForm'

const page = staffPage('publication-batches', '/publication-batches')

const batch = Schema.decodeSync(PublicationBatch)({
  kind: 'written',
  groupId: publishedRevisionId,
  name: 'Prawo budowlane',
  fresh: 5,
  fixes: 1,
  converted: 3,
  rejected: 2,
  duplicates: 1,
  drafts: Array.from({ length: 6 }, (_, index) => ({
    questionId: `20000000-0000-7000-8000-00000000000${index}`,
    revisionId: `30000000-0000-7000-8000-00000000000${index}`,
    version: 1,
    origin: 'mcp',
    withdrawn: false,
    title: `Pytanie ${index}`,
    suggestion: index === 0 ? 'cosmetic' : 'initial',
    previousId: index === 0 ? publishedRevisionId : null,
  })),
})

const pathId = '10000000-0000-7000-8000-000000000001'

const question: typeof WrittenQuestionDetails.Encoded = {
  examReports: { historical: 0, confirmed: 0, official: 0, total: 0, band: 'unobserved' },
  questionId: '20000000-0000-7000-8000-000000000000',
  document: {
    id: '50000000-0000-7000-8000-000000000001',
    abbreviation: 'PB',
    title: 'Prawo budowlane',
  },
  state: 'unpublished',
  publishedRevisionId: null,
  draft: null,
  paths: [
    {
      id: pathId,
      name: 'Drogi, kierowanie',
      specialization: { code: 'inzynieryjna-drogowa', name: 'Drogowa', description: null },
      kind: { code: 'kierowanie', name: 'Kierowanie' },
      scope: { code: 'bez-ograniczen', name: 'Bez ograniczeń' },
      assigned: true,
    },
  ],
}

const respond = (url: string) =>
  url.includes('/drafts/') || url.includes('/revisions/')
    ? encodedRevision({
        body: `Treść ${url.slice(-1)}`,
        classification: { difficulty: 2, importance: [{ pathId, importance: 'core' }] },
      })
    : question

test('the publisher can open the sixth draft, override a fix and leave a question out', async () => {
  page.api.mockImplementation((url, init) =>
    init?.method === 'GET'
      ? Promise.resolve(Response.json(respond(String(url))))
      : new Promise(() => {}),
  )
  await page.render(() => <PublicationBatchForm batch={batch} />, contentPublishPermission)
  expect(document.body.textContent).toContain('Treść 4')
  expect(document.body.textContent).toContain('Drogi, kierowanie')
  expect(document.body.textContent).not.toContain('Treść 5')
  await act(async () => document.querySelectorAll<HTMLElement>('[aria-expanded]')[5]?.click())
  expect(document.body.textContent).toContain('Treść 5')
  await act(async () => document.querySelectorAll<HTMLElement>('[role="checkbox"]')[5]?.click())
  await act(async () => document.querySelectorAll<HTMLElement>('[role="radio"]')[1]?.click())
  await press('Opublikuj partię')
  const payload = await page.sentPayload()
  expect(payload).toEqual({
    kind: 'written',
    groupId: batch.groupId,
    drafts: batch.drafts.slice(0, 5).map(({ questionId, revisionId, version }, index) => ({
      questionId,
      revisionId,
      version,
      changeKind: index === 0 ? 'substantive' : null,
    })),
  })
})
