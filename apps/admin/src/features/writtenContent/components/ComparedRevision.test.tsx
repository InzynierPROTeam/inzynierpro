// @vitest-environment jsdom
import { contentPublishPermission } from '@inzpro/domain/common/permission'
import React from 'react'
import { expect, test } from 'vitest'
import { button } from '~admin/features/content/test/RouteHarness'

import { questionPage, revision } from '../test/QuestionRouteHarness'
import { ComparedRevision } from './ComparedRevision'

const page = questionPage()

const publishedAt = '2026-01-01T12:00:00.000Z'

const compared = (overrides: Parameters<typeof revision>[0]) => () => (
  <ComparedRevision revision={revision({ publishedAt, ...overrides })} />
)

test('a superseded revision can be withdrawn', async () => {
  await page.render(compared({}), contentPublishPermission)

  expect(button('Wycofaj')).toBeDefined()
})

test('withdrawing needs the permission to publish', async () => {
  await page.render(compared({}))

  expect(button('Wycofaj')).toBeUndefined()
})

test.each([
  ['the current revision', { isCurrent: true }],
  ['a draft', { publishedAt: null }],
])('%s is not withdrawn from the comparison', async (_, overrides) => {
  await page.render(compared(overrides), contentPublishPermission)

  expect(button('Wycofaj')).toBeUndefined()
})

test('a withdrawn revision shows why instead', async () => {
  await page.render(
    compared({ withdrawnAt: '2026-01-02T12:00:00.000Z', withdrawalReason: 'Przepis uchylony.' }),
    contentPublishPermission,
  )

  expect(document.body.textContent).toContain('Przepis uchylony.')
  expect(button('Wycofaj')).toBeUndefined()
})
