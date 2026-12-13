// @vitest-environment jsdom
import {
  contentEditPermission,
  contentPublishPermission,
  contentVerifyPermission,
} from '@inzpro/domain/common/permission'
import React from 'react'
import { expect, test } from 'vitest'
import { button } from '~admin/features/content/test/RouteHarness'

import { questionPage, revision } from '../test/QuestionRouteHarness'
import { DraftDecisions } from './DraftDecisions'

const page = questionPage()

const decisions = (overrides: Parameters<typeof revision>[0]) => () => (
  <DraftDecisions
    revision={revision(overrides)}
    publishedRevisionId={null}
    disabled={false}
  />
)

const unverified = decisions({})

const verified = decisions({
  verification: {
    verifiedAt: '2026-01-02T12:00:00.000Z',
    verifierName: 'Anna Nowak',
    expertReasoning: 'Ocena ekspercka.',
  },
})

test('each decision is offered only with its grant', async () => {
  await page.render(unverified, contentVerifyPermission)

  expect(button('Zweryfikuj')).toBeDefined()
  expect(button('Opublikuj')).toBeUndefined()
})

test('editing alone offers no decision', async () => {
  await page.render(unverified, contentEditPermission)

  expect(button('Zweryfikuj')).toBeUndefined()
  expect(button('Opublikuj')).toBeUndefined()
})

test('an unverified draft cannot be published', async () => {
  await page.render(unverified, contentPublishPermission)

  expect(button('Opublikuj')?.disabled).toBe(true)
})

test('a verified draft can be published', async () => {
  await page.render(verified, contentPublishPermission)

  expect(button('Opublikuj')?.disabled).toBe(false)
})
