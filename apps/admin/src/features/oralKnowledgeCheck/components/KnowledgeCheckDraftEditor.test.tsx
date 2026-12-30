// @vitest-environment jsdom
import { KnowledgeCheckDraftRevision } from '@inzpro/api-contracts/modules/knowledge-check-content/responses'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { OralKnowledgeCheckId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { Schema } from 'effect'
import React, { act, useEffect, useState } from 'react'
import { expect, test, vi } from 'vitest'
import { button, press, staffPage, type } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { KnowledgeCheckDraftEditor } from './KnowledgeCheckDraftEditor'

const questionId = '20000000-0000-7000-8000-000000000001'
const checkId = OralKnowledgeCheckId.make('60000000-0000-7000-8000-000000000001')
const revisionId = '70000000-0000-7000-8000-000000000001'

const draft = (version: number, prompt: string) =>
  Schema.decodeSync(KnowledgeCheckDraftRevision)({
    revisionId,
    version,
    format: 'single_choice',
    prompt,
    options: ['Pierwsza', 'Druga', 'Trzecia'].map((text, index) => ({
      id: `80000000-0000-7000-8000-00000000000${index + 1}`,
      text,
      isCorrect: index === 0,
    })),
    explanation: {
      content: {
        version: 1,
        doc: {
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Wyjaśnienie' }] }],
        },
      },
      assets: [],
    },
    withdrawnAt: null,
    withdrawalReason: null,
  })

const page = staffPage(
  'content/oral-questions/$questionId',
  `/content/oral-questions/${questionId}`,
)

let receive: (next: KnowledgeCheckDraftRevision) => void

const Editor = () => {
  const [current, setCurrent] = useState(() => draft(1, 'Pytanie pierwsze'))

  useEffect(() => {
    receive = setCurrent
  }, [])

  return (
    <KnowledgeCheckDraftEditor
      checkId={checkId}
      draft={current}
      published={false}
    />
  )
}

const open = () => page.render(Editor, contentEditPermission)

const promptField = () => document.querySelector<HTMLTextAreaElement>('textarea[name="prompt"]')!

test('a newer draft replaces the unsaved fields only when asked', async () => {
  await open()
  await type(promptField(), 'Moje niezapisane pytanie')

  await act(async () => receive(draft(2, 'Pytanie drugie')))

  expect(promptField().value).toBe('Moje niezapisane pytanie')

  await press(m['content.loadLatest']())

  expect(promptField().value).toBe('Pytanie drugie')
  expect(button(m['content.loadLatest']())).toBeUndefined()
})

test('an untouched editor follows a newer draft', async () => {
  await open()

  await act(async () => receive(draft(2, 'Pytanie drugie')))

  expect(promptField().value).toBe('Pytanie drugie')
  expect(button(m['content.loadLatest']())).toBeUndefined()
})

test('a saved check stays in the fields when the draft cannot be reloaded', async () => {
  page.api.mockImplementation(() =>
    Promise.resolve(Response.json({ questionId, checkId, revisionId, version: 2 })),
  )
  await open()
  await type(promptField(), 'Pytanie zapisane ')

  await press(m['content.save']())

  await vi.waitFor(() => expect(promptField().value).toBe('Pytanie zapisane'))

  await type(promptField(), 'Pytanie poprawione')
  await press(m['content.save']())

  await vi.waitFor(() => expect(page.api).toHaveBeenCalledTimes(2))

  expect(
    Schema.decodeUnknownSync(Schema.Json)(
      await new Response(page.api.mock.calls[1]?.[1]?.body).json(),
    ),
  ).toMatchObject({
    version: 2,
    prompt: 'Pytanie poprawione',
  })
})

const trueFalseDraft = () =>
  Schema.decodeSync(KnowledgeCheckDraftRevision)({
    ...Schema.encodeSync(KnowledgeCheckDraftRevision)(draft(1, 'Protokół jest wymagany.')),
    format: 'true_false',
    options: ['Prawda', 'Fałsz'].map((text, index) => ({
      id: `80000000-0000-7000-8000-00000000000${index + 1}`,
      text,
      isCorrect: index === 0,
    })),
  })

const savedRequest = async () =>
  Schema.decodeUnknownSync(Schema.Json)(
    await new Response(page.api.mock.calls[0]?.[1]?.body).json(),
  )

test('a true or false check is saved as a single answer without option texts', async () => {
  page.api.mockImplementation(() =>
    Promise.resolve(Response.json({ questionId, checkId, revisionId, version: 2 })),
  )
  await page.render(
    () => (
      <KnowledgeCheckDraftEditor
        checkId={checkId}
        draft={trueFalseDraft()}
        published={false}
      />
    ),
    contentEditPermission,
  )

  expect(document.querySelector('textarea[aria-label]')).toBeNull()

  await act(async () =>
    [...document.querySelectorAll('label')].find(label => label.textContent === 'Fałsz')?.click(),
  )
  await press(m['content.save']())

  await vi.waitFor(() => expect(page.api).toHaveBeenCalledOnce())

  const request = await savedRequest()

  expect(request).toMatchObject({ format: 'true_false', correctAnswer: false })
  expect(request).not.toHaveProperty('options')
})

test('another option marked as correct is what gets saved', async () => {
  page.api.mockImplementation(() =>
    Promise.resolve(Response.json({ questionId, checkId, revisionId, version: 2 })),
  )
  await open()

  await act(async () =>
    [...document.querySelectorAll('label')]
      .filter(label => label.querySelector('.sr-only'))[2]
      ?.querySelector<HTMLElement>('[role="radio"]')
      ?.click(),
  )
  await press(m['content.save']())

  await vi.waitFor(() => expect(page.api).toHaveBeenCalledOnce())

  expect(await savedRequest()).toMatchObject({
    options: [
      { text: 'Pierwsza', isCorrect: false },
      { text: 'Druga', isCorrect: false },
      { text: 'Trzecia', isCorrect: true },
    ],
  })
})
