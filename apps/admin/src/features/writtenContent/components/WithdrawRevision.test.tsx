// @vitest-environment jsdom
import { contentPublishPermission } from '@inzpro/domain/common/permission'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import React from 'react'
import { expect, test, vi } from 'vitest'
import { dialog, press, type } from '~admin/features/content/test/RouteHarness'

import { publishedRevisionId, questionPage } from '../test/QuestionRouteHarness'
import { WithdrawRevision } from './WithdrawRevision'

const page = questionPage()

const Withdrawal = () => (
  <WithdrawRevision revisionId={QuestionRevisionId.make(publishedRevisionId)} />
)

test('a question is withdrawn only with a reason', async () => {
  await page.render(Withdrawal, contentPublishPermission)
  await press('Wycofaj')
  await press('Wycofaj', dialog())

  expect(dialog().textContent).toContain('Wpisz powód wycofania.')
  expect(page.api).not.toHaveBeenCalled()

  await type(dialog().querySelector('textarea')!, ' Przepis uchylony. ')
  await press('Wycofaj', dialog())

  await vi.waitFor(async () =>
    expect(await page.sentPayload()).toEqual({ reason: 'Przepis uchylony.' }),
  )
})
