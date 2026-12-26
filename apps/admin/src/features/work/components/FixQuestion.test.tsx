// @vitest-environment jsdom
import { WorkConflict } from '@inzpro/api-contracts/modules/work-items/errors'
import { WorkTarget } from '@inzpro/api-contracts/modules/work-items/responses'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { workKeys } from '@inzpro/queries/modules/work-items/keys'
import { Toaster } from '@inzpro/ui/components/toast'
import { Schema } from 'effect'
import React from 'react'
import { expect, test, vi } from 'vitest'
import { button, press, staffPage, userId } from '~admin/features/content/test/RouteHarness'

import { FixQuestion } from './FixQuestion'

const id = '20000000-0000-7000-8000-000000000001'
const page = staffPage('work/$id', `/work/${id}`)
const params = { id: WorkItemId.make(id) }
const item = workKeys.getWorkItem(userId, { params })

const target = Schema.decodeSync(WorkTarget)({
  type: 'written_question',
  targetId: id,
  questionText: 'Pytanie',
  revisionId: id,
  oralBody: null,
  solution: null,
  answers: [],
})

const Fix = () => (
  <>
    <FixQuestion target={target} />
    <Toaster closeLabel="Zamknij" />
  </>
)

const slowRunner = { timeout: 4000 }

test('a task closed in the meantime says so and reloads', async () => {
  page.api.mockImplementation((_url, init) =>
    init?.method === 'GET'
      ? new Promise(() => {})
      : Promise.resolve(
          Response.json(Schema.encodeSync(WorkConflict)(new WorkConflict()), { status: 409 }),
        ),
  )
  await page.render(Fix, workItemsHandlePermission)
  page.preload(item, { kind: 'question_issue', status: 'open' })

  await vi.waitFor(() => press('Popraw pytanie'), slowRunner)

  await vi.waitFor(() => {
    expect(document.body.textContent).toContain('odśwież zadanie')
    expect(page.isInvalidated(item)).toBe(true)
  }, slowRunner)
})

test('a task about the question can start its fix', async () => {
  await page.render(Fix, workItemsHandlePermission)
  page.preload(item, { kind: 'task', status: 'open' })

  await vi.waitFor(() => expect(button('Popraw pytanie')).toBeDefined(), slowRunner)
})
