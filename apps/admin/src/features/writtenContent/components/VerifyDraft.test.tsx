// @vitest-environment jsdom
import { WrittenQuestionNotFound } from '@inzpro/api-contracts/modules/written-content/errors'
import { contentVerifyPermission } from '@inzpro/domain/common/permission'
import { Toaster } from '@inzpro/ui/components/toast'
import { Schema } from 'effect'
import React, { act, useEffect, useState } from 'react'
import { expect, test, vi } from 'vitest'
import { dialog, press, type } from '~admin/features/content/test/RouteHarness'

import { questionPage, revision } from '../test/QuestionRouteHarness'
import { VerifyDraft } from './VerifyDraft'

const editionId = '60000000-0000-7000-8000-000000000001'

const page = questionPage()

let saveDraft: VoidFunction

const essentialReference = {
  position: 1,
  document: {
    id: '50000000-0000-7000-8000-000000000001',
    abbreviation: 'PB',
    title: 'Prawo budowlane',
  },
  address: 'art:18/ust:1',
  page: null,
  kind: 'direct_basis' as const,
  isCritical: true,
  currentEdition: { id: editionId, label: 'Tekst jednolity' },
  verification: null,
}

const verification = (initial: Parameters<typeof revision>[0]) => () => {
  const [current, setCurrent] = useState(() => revision(initial))

  useEffect(() => {
    saveDraft = () => setCurrent(revision({ ...initial, version: 2 }))
  }, [])

  return (
    <>
      <VerifyDraft
        revision={current}
        disabled={false}
      />
      <Toaster closeLabel="Zamknij" />
    </>
  )
}

const reasoning = () => dialog().querySelector('textarea')!

test('a question without an essential reference is verified by expert judgement', async () => {
  await page.render(verification({}), contentVerifyPermission)
  await press('Zweryfikuj')

  await type(reasoning(), ' Praktyka budowlana. ')
  await press('Zweryfikuj', dialog())

  await vi.waitFor(async () =>
    expect(await page.sentPayload()).toEqual({
      version: 1,
      verification: { kind: 'expert', reasoning: 'Praktyka budowlana.' },
    }),
  )
})

test('an essential reference is verified against its current edition with a reasoning', async () => {
  await page.render(verification({ references: [essentialReference] }), contentVerifyPermission)
  await press('Zweryfikuj')

  await press('Zweryfikuj', dialog())

  expect(dialog().textContent).toContain('Wpisz uzasadnienie.')
  expect(page.api).not.toHaveBeenCalled()

  await type(reasoning(), 'Przepis wskazuje inwestora.')
  await press('Zweryfikuj', dialog())

  await vi.waitFor(async () =>
    expect(await page.sentPayload()).toEqual({
      version: 1,
      verification: {
        kind: 'sources',
        references: [{ position: 1, editionId, reasoning: 'Przepis wskazuje inwestora.' }],
      },
    }),
  )
})

test('a verification states the version that was read when the dialog opened', async () => {
  await page.render(verification({}), contentVerifyPermission)
  await press('Zweryfikuj')
  await act(async () => saveDraft())

  await type(reasoning(), 'Praktyka budowlana.')
  await press('Zweryfikuj', dialog())

  await vi.waitFor(async () => expect(await page.sentPayload()).toMatchObject({ version: 1 }))
})

test('a question removed in the meantime reads as a changed draft', async () => {
  page.api.mockResolvedValue(
    Response.json(Schema.encodeSync(WrittenQuestionNotFound)(new WrittenQuestionNotFound()), {
      status: 404,
    }),
  )
  await page.render(verification({}), contentVerifyPermission)
  await press('Zweryfikuj')

  await type(reasoning(), 'Praktyka budowlana.')
  await press('Zweryfikuj', dialog())

  await vi.waitFor(() =>
    expect(document.body.textContent).toContain('Ktoś w międzyczasie zmienił tę wersję roboczą.'),
  )
})
