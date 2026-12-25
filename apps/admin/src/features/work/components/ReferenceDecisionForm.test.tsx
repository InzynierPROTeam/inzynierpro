// @vitest-environment jsdom
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { workKeys } from '@inzpro/queries/modules/work-items/keys'
import { constVoid } from 'effect/Function'
import React from 'react'
import { expect, test, vi } from 'vitest'
import { press, staffPage, type, userId } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { ReferenceDecisionForm } from './ReferenceDecisionForm'

const page = staffPage('work/$id', '/work/21000000-0000-7000-8000-000000000221')

test('a whitespace-only decision explains why it cannot be saved', async () => {
  const resolve = vi.fn(async () => {})
  const close = vi.fn()

  await page.render(
    () => (
      <ReferenceDecisionForm
        onResolve={resolve}
        close={close}
      />
    ),
    workItemsHandlePermission,
  )

  await type(document.querySelector('textarea')!, '   ')
  await press(m['work.save']())

  expect(document.body.textContent).toContain(m['work.referenceReasoningInvalid']())
  expect(resolve).not.toHaveBeenCalled()
  expect(close).not.toHaveBeenCalled()
})

test('a refused decision reloads the task', async () => {
  const resolve = async () => Promise.reject(new Error('refused'))

  await page.render(
    () => (
      <ReferenceDecisionForm
        onResolve={resolve}
        close={constVoid}
      />
    ),
    workItemsHandlePermission,
  )
  page.preload(workKeys.queue(userId), null)

  await type(document.querySelector('textarea')!, 'Przepis bez zmian.')
  await press(m['work.save']())

  await vi.waitFor(() => expect(page.isInvalidated(workKeys.queue(userId))).toBe(true))
})
