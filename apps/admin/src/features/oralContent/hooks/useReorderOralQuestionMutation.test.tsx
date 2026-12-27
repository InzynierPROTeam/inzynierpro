// @vitest-environment jsdom
import { OralStructureInvalid } from '@inzpro/api-contracts/modules/oral-content/errors'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { oralContentKeys } from '@inzpro/queries/modules/oral-content/keys'
import { Schema } from 'effect'
import React from 'react'
import { expect, test, vi } from 'vitest'
import { press, staffPage, userId } from '~admin/features/content/test/RouteHarness'

import { useReorderOralQuestionMutation } from './useReorderOralQuestionMutation'

const page = staffPage('/', '/')
const questionId = OralQuestionId.make('20000000-0000-7000-8000-000000000001')
const neighborId = OralQuestionId.make('20000000-0000-7000-8000-000000000002')

const Reorder = () => {
  const reorder = useReorderOralQuestionMutation()

  const move = () =>
    reorder.mutate({ params: { questionId }, payload: { neighborId, direction: 'before' } })

  return <button onClick={move}>move</button>
}

test('a refused reorder reloads the list it was based on', async () => {
  page.api.mockResolvedValue(
    Response.json(Schema.encodeSync(OralStructureInvalid)(new OralStructureInvalid()), {
      status: 400,
    }),
  )
  await page.render(Reorder)
  page.preload(oralContentKeys.lists(userId), null)
  await press('move')

  await vi.waitFor(() => expect(page.isInvalidated(oralContentKeys.lists(userId))).toBe(true))
})
