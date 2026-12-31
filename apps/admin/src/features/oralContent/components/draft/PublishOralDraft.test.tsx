// @vitest-environment jsdom
import { ChangeKindMismatch } from '@inzpro/api-contracts/modules/learning-content/errors'
import { OralRevision } from '@inzpro/api-contracts/modules/oral-content/responses'
import { contentPublishPermission } from '@inzpro/domain/common/permission'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Schema } from 'effect'
import React, { act } from 'react'
import { expect, test, vi } from 'vitest'
import { dialog, press, staffPage } from '~admin/features/content/test/RouteHarness'

import { PublishOralDraft } from './PublishOralDraft'

const questionId = '20000000-0000-7000-8000-000000000001'
const publishedRevisionId = '30000000-0000-7000-8000-000000000002'

const page = staffPage(
  'content/oral-questions/$questionId',
  `/content/oral-questions/${questionId}`,
)

const content = {
  content: { version: 1, doc: { type: 'doc', content: [{ type: 'paragraph' }] } },
  assets: [],
}

const draft: typeof OralRevision.Encoded = {
  revisionId: '30000000-0000-7000-8000-000000000001',
  changeKind: null,
  origin: 'manual',
  authorName: 'Anna Nowak',
  createdAt: '2026-01-01T12:00:00.000Z',
  publishedAt: null,
  withdrawnAt: null,
  isCurrent: false,
  version: 1,
  body: content,
  answer: content,
  classification: null,
  expansion: null,
  withdrawalReason: null,
  references: [],
  verification: null,
  hardCount: 0,
  mediumCount: 0,
  easyCount: 0,
}

const published: typeof OralRevision.Encoded = {
  ...draft,
  revisionId: publishedRevisionId,
  changeKind: 'initial',
  publishedAt: '2026-01-01T12:00:00.000Z',
  isCurrent: true,
}

const Republication = () => (
  <PublishOralDraft
    revision={Schema.decodeSync(OralRevision)(draft)}
    publishedRevisionId={OralRevisionId.make(publishedRevisionId)}
    disabled={false}
  />
)

const sentPayloads = () =>
  Promise.all(
    page.api.mock.calls
      .filter(([, init]) => init?.method === 'POST')
      .map(([, init]) => new Response(init?.body).json()),
  )

const chooseChange = async (name: string) => {
  const option = [...dialog().querySelectorAll('label')].find(label =>
    label.textContent?.startsWith(name),
  )

  await act(async () => option?.querySelector<HTMLElement>('[role="radio"]')?.click())
}

test('a choice made before the current revision was withdrawn does not block the retry', async () => {
  let withdrawnAt: string | null = null

  page.api.mockImplementation((_url, init) => {
    if (init?.method === 'GET') {
      return Promise.resolve(Response.json({ ...published, withdrawnAt }))
    }

    withdrawnAt = '2026-01-03T12:00:00.000Z'

    return Promise.resolve(
      Response.json(Schema.encodeSync(ChangeKindMismatch)(new ChangeKindMismatch()), {
        status: 422,
      }),
    )
  })
  await page.render(Republication, contentPublishPermission)
  await press('Opublikuj')
  await vi.waitFor(() => expect(dialog().querySelector('[role="radio"]')).not.toBeNull())

  await chooseChange('Zmiana kosmetyczna')
  await press('Opublikuj', dialog())
  await vi.waitFor(() => expect(dialog().textContent).toContain('wycofana'))
  await press('Opublikuj', dialog())

  await vi.waitFor(async () =>
    expect(await sentPayloads()).toEqual([
      { version: 1, changeKind: 'cosmetic' },
      { version: 1, changeKind: 'substantive' },
    ]),
  )
})
