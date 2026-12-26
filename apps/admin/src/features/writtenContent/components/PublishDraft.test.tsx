// @vitest-environment jsdom
import { ChangeKindMismatch } from '@inzpro/api-contracts/modules/learning-content/errors'
import { WrittenDraftContentInvalid } from '@inzpro/api-contracts/modules/written-content/errors'
import { contentPublishPermission } from '@inzpro/domain/common/permission'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Toaster } from '@inzpro/ui/components/toast'
import { Schema } from 'effect'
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

const RepublicationAfterWithdrawal = () => (
  <PublishDraft
    revision={revision()}
    publishedRevisionId={QuestionRevisionId.make(publishedRevisionId)}
    disabled={false}
  />
)

test('a republication after a withdrawal is substantive without asking', async () => {
  page.api.mockImplementation((_url, init) =>
    init?.method === 'GET'
      ? Promise.resolve(Response.json({ ...published, withdrawnAt: '2026-01-03T12:00:00.000Z' }))
      : new Promise<Response>(() => {}),
  )
  await page.render(RepublicationAfterWithdrawal, contentPublishPermission)
  await press('Opublikuj')

  await vi.waitFor(() => expect(dialog().textContent).toContain('wycofana'))
  expect(dialog().querySelector('[role="radio"]')).toBeNull()
  expect(dialog().textContent).not.toContain('Zmiana kosmetyczna')

  await press('Opublikuj', dialog())

  await vi.waitFor(async () =>
    expect(await page.sentPayload()).toEqual({ version: 1, changeKind: 'substantive' }),
  )
})

const RefusedPublication = () => (
  <>
    <FirstPublication />
    <Toaster closeLabel="Zamknij" />
  </>
)

test('a publication refused for a missing explanation says so', async () => {
  page.api.mockImplementation(() =>
    Promise.resolve(
      Response.json(
        Schema.encodeSync(WrittenDraftContentInvalid)(new WrittenDraftContentInvalid()),
        {
          status: 422,
        },
      ),
    ),
  )
  await page.render(RefusedPublication, contentPublishPermission)
  await press('Opublikuj')
  await press('Opublikuj', dialog())

  await vi.waitFor(() =>
    expect(document.body.textContent).toContain('Dodaj wyjaśnienie poprawnej odpowiedzi'),
  )
})

const sentPayloads = () =>
  Promise.all(
    page.api.mock.calls
      .filter(([, init]) => init?.method === 'POST')
      .map(([, init]) => new Response(init?.body).json()),
  )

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
