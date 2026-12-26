// @vitest-environment jsdom
import {
  contentEditPermission,
  contentPublishPermission,
  contentVerifyPermission,
} from '@inzpro/domain/common/permission'
import React from 'react'
import { expect, test } from 'vitest'
import { button } from '~admin/features/content/test/RouteHarness'

import {
  checkedEditionId,
  questionPage,
  replacementEditionId,
  revision,
  sourceVerified,
} from '../test/QuestionRouteHarness'
import { DraftDecisions } from './DraftDecisions'
import { DraftReview } from './DraftReview'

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

test('a draft checked against a replaced edition has to be verified again', async () => {
  await page.render(
    () => (
      <DraftReview
        revision={revision(sourceVerified(replacementEditionId))}
        publishedRevisionId={null}
      />
    ),
    contentVerifyPermission,
    contentPublishPermission,
  )

  expect(document.body.textContent).toContain('Zweryfikuj tę wersję ponownie')
  expect(button('Zweryfikuj')?.disabled).toBe(false)
  expect(button('Opublikuj')?.disabled).toBe(true)
})

test('a draft checked against current editions can be published', async () => {
  await page.render(
    () => (
      <DraftReview
        revision={revision(sourceVerified(checkedEditionId))}
        publishedRevisionId={null}
      />
    ),
    contentPublishPermission,
  )

  expect(document.body.textContent).not.toContain('Zweryfikuj tę wersję ponownie')
  expect(button('Opublikuj')?.disabled).toBe(false)
})

test('a verified draft can be published', async () => {
  await page.render(verified, contentPublishPermission)

  expect(button('Opublikuj')?.disabled).toBe(false)
})
