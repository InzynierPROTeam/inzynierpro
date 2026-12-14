// @vitest-environment jsdom
import { OralQuizCheck, OralSessionQuiz } from '@inzpro/api-contracts/modules/oral-study/responses'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { Schema } from 'effect'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, test, vi } from 'vitest'

import { OralQuizCheckForm } from './OralQuizCheckForm'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

const userId = UserId.make('10000000-0000-4000-8000-000000000001')
const pathId = QualificationPathId.make('10000000-0000-4000-8000-000000000002')

const quiz = Schema.decodeSync(OralSessionQuiz)({
  id: '10000000-0000-4000-8000-000000000003',
  sessionId: '10000000-0000-4000-8000-000000000004',
  earnedXp: 0,
  checkCount: 1,
  answerableCount: 1,
  answeredCount: 0,
  isCompleted: false,
})

const check = (isWithdrawn: boolean) =>
  Schema.decodeSync(OralQuizCheck)({
    position: 1,
    format: 'true_false',
    prompt: 'Kierownik budowy prowadzi dziennik budowy.',
    options: [
      { id: '10000000-0000-4000-8000-000000000005', text: 'Prawda' },
      { id: '10000000-0000-4000-8000-000000000006', text: 'Fałsz' },
    ],
    isWithdrawn,
    result: null,
  })

let unmount: () => void

afterEach(() => act(async () => unmount()))

const render = async (shown: OralQuizCheck) => {
  const container = document.body.appendChild(document.createElement('div'))
  const root = createRoot(container)

  unmount = () => {
    root.unmount()
    container.remove()
  }

  const rootRoute = createRootRoute({ component: Outlet })
  const app = createRoute({ getParentRoute: () => rootRoute, id: '(app)' })
  const authenticated = createRoute({ getParentRoute: () => app, id: '_authenticated' })

  const onboarded = createRoute({
    getParentRoute: () => authenticated,
    id: '_onboarded',
    beforeLoad: () => ({ selectedPath: { id: pathId }, session: { user: { id: userId } } }),
  })

  const page = createRoute({
    getParentRoute: () => onboarded,
    path: 'quiz',
    component: () => (
      <OralQuizCheckForm
        quiz={quiz}
        check={shown}
      />
    ),
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      app.addChildren([authenticated.addChildren([onboarded.addChildren([page])])]),
    ]),
    history: createMemoryHistory({ initialEntries: ['/quiz'] }),
  })

  await router.load()
  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  )

  return container
}

const radioStates = (container: HTMLElement) =>
  [...container.querySelectorAll('[role="radio"]')].map(radio =>
    radio.getAttribute('aria-disabled'),
  )

test('an open check can be answered', async () => {
  const container = await render(check(false))

  expect(radioStates(container)).toStrictEqual([null, null])
  expect(container.querySelector('button[type="submit"]')).not.toBeNull()
  expect(container.textContent).not.toContain('zostało wycofane')
})

test('a withdrawn check says so and cannot be answered', async () => {
  const container = await render(check(true))

  expect(container.textContent).toContain('To pytanie zostało wycofane')
  expect(radioStates(container)).toStrictEqual(['true', 'true'])
  expect(container.querySelector('button[type="submit"]')).toBeNull()
})
