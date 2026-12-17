// @vitest-environment jsdom
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import React, { act } from 'react'
import { expect, test, vi } from 'vitest'
import { press, staffPage } from '~admin/features/content/test/RouteHarness'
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

  const reasoning = document.querySelector('textarea')!
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(
      reasoning,
      '   ',
    )
    reasoning.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await press(m['work.save']())

  expect(document.body.textContent).toContain(m['work.referenceReasoningInvalid']())
  expect(resolve).not.toHaveBeenCalled()
  expect(close).not.toHaveBeenCalled()
})
