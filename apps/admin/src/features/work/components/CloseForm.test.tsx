// @vitest-environment jsdom
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { WorkSourceCount, workStatusDone } from '@inzpro/domain/modules/work-items/work-item'
import { Toaster } from '@inzpro/ui/components/toast'
import { constVoid } from 'effect/Function'
import React from 'react'
import { expect, test, vi } from 'vitest'
import { press, staffPage, type } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { CloseForm } from './CloseForm'

const page = staffPage('work/$id', '/work/21000000-0000-7000-8000-000000000221')

const Close = () => (
  <>
    <CloseForm
      close={constVoid}
      attachedCount={WorkSourceCount.make(0)}
      outcomes={[workStatusDone]}
      reasonRequiredFor={workStatusDone}
    />
    <Toaster closeLabel="Zamknij" />
  </>
)

const slowRunner = { timeout: 4000 }

const reason = () => document.querySelector<HTMLTextAreaElement>('#reply')!

const sent = () => page.api.mock.calls.filter(([, init]) => init?.method !== 'GET')

test('a reference check asks for a reason before it closes', async () => {
  await page.render(Close, workItemsHandlePermission)

  await type(reason(), '   ')
  await press(m['work.save']())

  expect(document.body.textContent).toContain(m['work.reasonRequired']())
  expect(sent()).toHaveLength(0)

  await type(reason(), 'Przepis bez zmian.')
  await press(m['work.save']())

  await vi.waitFor(() => expect(sent()).toHaveLength(1), slowRunner)
  expect(await page.sentPayload()).toMatchObject({ status: 'done', reply: 'Przepis bez zmian.' })
})
