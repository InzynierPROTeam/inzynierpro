// @vitest-environment jsdom
import { MockExamAttempt } from '@inzpro/api-contracts/modules/mock-exams/responses'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { latestMockExamAttemptQueryOptions } from '@inzpro/queries/modules/mock-exams/queries'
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
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { apiHttpClient } from '~platform/lib/api-client'

import { LatestMockExamSection } from './LatestMockExamSection'

const userId = UserId.make('10000000-0000-7000-8000-000000000001')
const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000002')

const attempt = Schema.decodeSync(MockExamAttempt)({
  id: '10000000-0000-7000-8000-000000000003',
  status: 'finished',
  earnedXp: 12,
  badges: [],
  pauseCount: 0,
  pauseSeconds: 0,
  startedAt: '2026-11-17T12:00:00.000Z',
  finishedAt: '2026-11-17T12:01:00.000Z',
  deadline: '2026-11-17T12:10:00.000Z',
  serverTime: '2026-11-17T12:01:00.000Z',
  endReason: 'submitted',
  retryOf: null,
  retryQuestionCount: 0,
  durationMinutes: 10,
  passThreshold: 2,
  questionCount: 3,
  sections: [{ position: 1, name: 'Prawo budowlane', questionCount: 3 }],
  questions: [1, 2, 3].map(position => ({ position, isAnswered: true, isFlagged: false })),
  result: {
    correct: 2,
    incorrect: 1,
    unanswered: 0,
    scored: 3,
    percent: 67,
    passed: true,
    activeSeconds: 60,
    pauseCount: 0,
    pauseSeconds: 0,
    sections: [{ position: 1, name: 'Prawo budowlane', questionCount: 3, correct: 2 }],
  },
})

const unfinished: MockExamAttempt = {
  ...attempt,
  result: null,
  finishedAt: null,
  endReason: null,
}

let root: Root
let container: HTMLDivElement
let queryClient: QueryClient

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('scrollTo', () => undefined)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })
})

afterEach(async () => {
  await act(async () => root.unmount())
  queryClient.clear()
  container.remove()
  vi.unstubAllGlobals()
})

const renderLatestAttempt = async (latest: MockExamAttempt | null) => {
  queryClient.setQueryData(
    latestMockExamAttemptQueryOptions(apiHttpClient, userId, {
      params: { qualificationPathId: pathId },
    }).queryKey,
    latest,
  )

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
    path: 'pisemny/egzamin',
    component: LatestMockExamSection,
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      app.addChildren([authenticated.addChildren([onboarded.addChildren([page])])]),
    ]),
    history: createMemoryHistory({ initialEntries: ['/pisemny/egzamin'] }),
  })

  await router.load()
  await act(async () =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  )
}

const cardTitle = () => container.querySelector('h3')?.textContent

it('invites the learner to the first exam when there is no attempt', async () => {
  await renderLatestAttempt(null)

  expect(cardTitle()).toBe('Brak egzaminu')
  expect(container.textContent).toContain('Zacznij pierwszy egzamin')
})

it('shows a running countdown and a way back into an attempt in progress', async () => {
  await renderLatestAttempt({ ...unfinished, status: 'in-progress' })

  expect(cardTitle()).toBe('Egzamin trwa')
  expect(container.querySelector('[role="timer"]')?.getAttribute('aria-label')).toBe(
    'Pozostały czas',
  )
  expect(container.textContent).toContain('Wróć do egzaminu')
})

it('shows the frozen remaining time of a paused attempt', async () => {
  await renderLatestAttempt({ ...unfinished, status: 'paused' })

  expect(cardTitle()).toBe('Egzamin wstrzymany')
  expect(container.querySelector('[role="timer"]')?.getAttribute('aria-label')).toBe(
    'Pozostały czas, wstrzymany',
  )
})

it('links a finished attempt to its summary without showing the score', async () => {
  await renderLatestAttempt(attempt)

  expect(cardTitle()).toBe('Egzamin zakończony')
  expect(container.textContent).not.toContain('Poprawne')
  expect(container.querySelector('a[href$="/podsumowanie"]')).not.toBeNull()
  expect(container.textContent).toContain('Zacznij nowy egzamin')
})

it('says the time ran out for an attempt finished by the deadline', async () => {
  await renderLatestAttempt({ ...attempt, endReason: 'time-expired' })

  expect(cardTitle()).toBe('Czas egzaminu minął')
})

it('offers a new exam after an abandoned attempt without a summary', async () => {
  await renderLatestAttempt({ ...unfinished, status: 'abandoned' })

  expect(cardTitle()).toBe('Egzamin porzucony')
  expect(container.querySelector('a[href$="/podsumowanie"]')).toBeNull()
  expect(container.textContent).toContain('Zacznij nowy egzamin')
})
