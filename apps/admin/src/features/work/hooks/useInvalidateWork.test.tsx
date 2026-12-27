// @vitest-environment jsdom
import { WorkConflict } from '@inzpro/api-contracts/modules/work-items/errors'
import { Uuid } from '@inzpro/domain/common/id'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { oralContentKeys } from '@inzpro/queries/modules/oral-content/keys'
import { workKeys } from '@inzpro/queries/modules/work-items/keys'
import { writtenContentKeys } from '@inzpro/queries/modules/written-content/keys'
import { Schema } from 'effect'
import React from 'react'
import { expect, test, vi } from 'vitest'
import { press, staffPage, userId } from '~admin/features/content/test/RouteHarness'
import { useRemoveMemberMutation } from '~admin/features/team/hooks/useRemoveMemberMutation'
import { useWithdrawRevisionMutation } from '~admin/features/writtenContent/hooks/useWithdrawRevisionMutation'

import { useAssignWorkMutation } from './useAssignWorkMutation'

const id = '20000000-0000-7000-8000-000000000001'
const page = staffPage('/', '/')

const Writes = () => {
  const assign = useAssignWorkMutation()
  const remove = useRemoveMemberMutation(() => {})
  const withdraw = useWithdrawRevisionMutation(() => {})

  const assignTask = () =>
    assign.mutate({ params: { id: WorkItemId.make(id) }, payload: { assigneeId: null } })

  const removeFromTeam = () => remove.mutate({ params: { userId: UserId.make(id) } })

  const withdrawQuestion = () =>
    withdraw.mutate({
      params: {
        questionId: WrittenQuestionId.make(id),
        revisionId: QuestionRevisionId.make(Uuid.make(id)),
      },
      payload: { reason: 'Uchylony przepis.' },
    })

  return (
    <>
      <button onClick={assignTask}>assign</button>
      <button onClick={removeFromTeam}>remove</button>
      <button onClick={withdrawQuestion}>withdraw</button>
    </>
  )
}

const cached = async (...keys: ReadonlyArray<ReadonlyArray<unknown>>) => {
  await page.render(Writes)
  keys.forEach(key => page.preload(key, null))
}

const invalidated = (...keys: ReadonlyArray<ReadonlyArray<unknown>>) =>
  vi.waitFor(() => expect(keys.map(page.isInvalidated)).toEqual(keys.map(() => true)))

const workViews = [workKeys.queue(userId)]
const questionViews = [writtenContentKeys.lists(userId), oralContentKeys.lists(userId)]

test('a change to a task refreshes the questions that list it', async () => {
  page.api.mockResolvedValue(Response.json({ id }))
  await cached(...workViews, ...questionViews)
  await press('assign')
  await invalidated(...workViews, ...questionViews)
})

test('a refused change to a task reloads it', async () => {
  page.api.mockResolvedValue(
    Response.json(Schema.encodeSync(WorkConflict)(new WorkConflict()), { status: 409 }),
  )
  await cached(...workViews)
  await press('assign')
  await invalidated(...workViews)
})

test('a team change refreshes who a task can be assigned to', async () => {
  page.api.mockResolvedValue(new Response(null, { status: 204 }))
  await cached(workKeys.filters(userId), ...workViews)
  await press('remove')
  await invalidated(workKeys.filters(userId), ...workViews)
})

test('withdrawing a question refreshes the tasks that show it', async () => {
  page.api.mockResolvedValue(new Response(null, { status: 204 }))
  await cached(...workViews)
  await press('withdraw')
  await invalidated(...workViews)
})
