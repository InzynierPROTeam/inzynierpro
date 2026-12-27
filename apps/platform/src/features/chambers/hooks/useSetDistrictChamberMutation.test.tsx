import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
// @vitest-environment jsdom
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { oralStudyKeys } from '@inzpro/queries/modules/oral-study/keys'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, it, vi } from 'vitest'

import { useSetDistrictChamberMutation } from './useSetDistrictChamberMutation'

const userId = UserId.make('10000000-0000-7000-8000-000000000001')
const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000002')
const chamberId = DistrictChamberId.make('10000000-0000-7000-8000-000000000003')

afterEach(() => vi.unstubAllGlobals())

it('marks the oral questions stale, because they show the links to the chosen chamber', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('fetch', () =>
    Promise.resolve(
      Response.json({ qualificationPathId: pathId, existing: true, archived: false }),
    ),
  )
  const client = new QueryClient()
  const questionKey = [...oralStudyKeys.oralQuestions(userId), 'getOralQuestionDetails', pathId]
  client.setQueryData(questionKey, {})

  const root = createRoot(document.createElement('div'))

  const ChooseButton = () => {
    const { mutate } = useSetDistrictChamberMutation(userId)

    React.useEffect(() => {
      mutate({
        params: { qualificationPathId: pathId },
        payload: { districtChamberId: chamberId },
      })
    }, [mutate])

    return null
  }

  const router = createRouter({
    routeTree: createRootRoute({ component: ChooseButton }),
    history: createMemoryHistory(),
  })

  await router.load()
  await act(async () =>
    root.render(
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  )

  await vi.waitFor(() => expect(client.getQueryState(questionKey)?.isInvalidated).toBe(true))
  await act(async () => root.unmount())
  client.clear()
})
