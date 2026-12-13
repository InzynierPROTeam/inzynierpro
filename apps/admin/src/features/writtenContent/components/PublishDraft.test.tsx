// @vitest-environment jsdom
import { contentPublishPermission } from '@inzpro/domain/common/permission'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import React, { act } from 'react'
import { expect, test, vi } from 'vitest'
import { dialog, press } from '~admin/features/content/test/RouteHarness'

import {
  encodedRevision,
  publishedRevisionId,
  questionPage,
  revision,
} from '../test/QuestionRouteHarness'
import { PublishDraft } from './PublishDraft'

const page = questionPage()

const published = encodedRevision({
  revisionId: publishedRevisionId,
  changeKind: 'initial',
  publishedAt: '2026-01-01T12:00:00.000Z',
  isCurrent: true,
})

const withAnotherCorrectAnswer = {
  answers: published.answers.map((answer, index) => ({ ...answer, isCorrect: index === 1 })),
}

const FirstPublication = () => (
  <PublishDraft
    revision={revision()}
    publishedRevisionId={null}
    disabled={false}
  />
)

const Republication = () => (
  <PublishDraft
    revision={revision(withAnotherCorrectAnswer)}
    publishedRevisionId={QuestionRevisionId.make(publishedRevisionId)}
    disabled={false}
  />
)

const servePublishedRevision = () =>
  page.api.mockImplementation((_url, init) =>
    init?.method === 'GET'
      ? Promise.resolve(Response.json(published))
      : new Promise<Response>(() => {}),
  )

const chooseChange = async (name: string) => {
  const option = [...dialog().querySelectorAll('label')].find(label =>
    label.textContent?.startsWith(name),
  )

  await act(async () => option?.querySelector<HTMLElement>('[role="radio"]')?.click())
}

test('the first publication asks for no change kind', async () => {
  await page.render(FirstPublication, contentPublishPermission)
  await press('Opublikuj')

  expect(dialog().querySelector('[role="radiogroup"]')).toBeNull()

  await press('Opublikuj', dialog())

  await vi.waitFor(async () =>
    expect(await page.sentPayload()).toEqual({ version: 1, changeKind: null }),
  )
})

test('a republication suggests a substantive change and waits for the choice', async () => {
  servePublishedRevision()
  await page.render(Republication, contentPublishPermission)
  await press('Opublikuj')

  await vi.waitFor(() => expect(dialog().textContent).toContain('to raczej zmiana merytoryczna'))
  expect(dialog().querySelector('[role="radio"][aria-checked="true"]')).toBeNull()

  await press('Opublikuj', dialog())

  expect(dialog().textContent).toContain('Wybierz rodzaj zmiany.')

  await chooseChange('Zmiana merytoryczna')
  await press('Opublikuj', dialog())

  await vi.waitFor(async () =>
    expect(await page.sentPayload()).toEqual({ version: 1, changeKind: 'substantive' }),
  )
})
