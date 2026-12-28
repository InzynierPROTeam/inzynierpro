// @vitest-environment jsdom
import { contentEditPermission, contentPublishPermission } from '@inzpro/domain/common/permission'
import {
  OralKnowledgeCheckId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import React, { act } from 'react'
import { expect, test, vi } from 'vitest'
import { button, dialog, press, staffPage, type } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { KnowledgeCheckHistory } from './KnowledgeCheckHistory'

const questionId = '20000000-0000-7000-8000-000000000001'
const checkId = OralKnowledgeCheckId.make('60000000-0000-7000-8000-000000000001')
const currentRevisionId = OralKnowledgeCheckRevisionId.make('70000000-0000-7000-8000-000000000003')
const earlierRevisionId = '70000000-0000-7000-8000-000000000002'
const withdrawnRevisionId = '70000000-0000-7000-8000-000000000001'

const revision = (revisionId: string, prompt: string, withdrawalReason: string | null = null) => ({
  revisionId,
  format: 'true_false',
  prompt,
  options: [],
  explanation: { content: { version: 1, doc: { type: 'doc', content: [] } }, assets: [] },
  publishedAt: '2026-12-01T10:00:00.000Z',
  withdrawnAt: withdrawalReason === null ? null : '2026-12-02T10:00:00.000Z',
  withdrawalReason,
})

const history = {
  data: [
    revision(currentRevisionId, 'Obowiązujące pytanie'),
    revision(earlierRevisionId, 'Starsze pytanie'),
    revision(withdrawnRevisionId, 'Błędne pytanie', 'Zła odpowiedź'),
  ],
  meta: { total: 3, page: 1, limit: 10, offset: 0 },
}

const page = staffPage(
  'content/oral-questions/$questionId',
  `/content/oral-questions/${questionId}`,
)

const History = () => (
  <KnowledgeCheckHistory
    checkId={checkId}
    currentRevisionId={currentRevisionId}
  />
)

const row = (prompt: string) =>
  [...document.querySelectorAll('li')].find(item => item.textContent?.includes(prompt))!

const open = async (...permissions: Parameters<typeof page.render>[1][]) => {
  page.api.mockImplementation(async (_, init) =>
    init?.method === 'GET' ? Response.json(history) : new Promise<Response>(() => {}),
  )
  await page.render(History, ...permissions)

  expect(page.api).not.toHaveBeenCalled()

  await press(m['content.history']())
  await act(async () => vi.waitFor(() => expect(row('Starsze pytanie')).toBeDefined()))
}

test('the history opens on demand and offers to withdraw only earlier standing versions', async () => {
  await open(contentPublishPermission)

  expect(row('Obowiązujące pytanie').textContent).toContain(
    m['knowledgeCheckContent.currentRevision'](),
  )
  expect(button(m['content.withdraw'](), row('Obowiązujące pytanie'))).toBeUndefined()
  expect(row('Błędne pytanie').textContent).toContain('Zła odpowiedź')
  expect(button(m['content.withdraw'](), row('Błędne pytanie'))).toBeUndefined()

  await press(m['content.withdraw'](), row('Starsze pytanie'))

  expect(dialog().textContent).toContain(m['knowledgeCheckContent.withdrawEarlierTitle']())

  await type(dialog().querySelector('textarea')!, 'Błąd w treści')
  await press(m['content.withdraw'](), dialog())

  const [url, init] = page.api.mock.calls.at(-1)!

  expect(url.pathname).toContain(`/revisions/${earlierRevisionId}/withdrawal`)
  expect(await new Response(init?.body).json()).toEqual({ reason: 'Błąd w treści' })
})

test('a member who cannot publish reads the history without withdrawing', async () => {
  await open(contentEditPermission)

  expect(button(m['content.withdraw']())).toBeUndefined()
})
