// @vitest-environment jsdom
import {
  MockExamAttemptNotInProgress,
  MockExamRetryUnavailable,
} from '@inzpro/api-contracts/modules/mock-exams/errors'
import { MockExamAttempt } from '@inzpro/api-contracts/modules/mock-exams/responses'
import { InternalServerError } from '@inzpro/api-contracts/utils/api-error'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  AttemptQuestionPosition,
  MockExamAttemptId,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { mockExamAttemptQueryOptions } from '@inzpro/queries/modules/mock-exams/queries'
import { writtenStudyKeys } from '@inzpro/queries/modules/written-study/keys'
import { Toaster } from '@inzpro/ui/components/toast'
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
import React, { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { apiHttpClient } from '~platform/lib/api-client'

import { useFinishAttemptMutation } from '../hooks/useFinishAttemptMutation'
import { useRefreshMockExamProgress } from '../hooks/useRefreshMockExamProgress'
import { AttemptActionsMenu } from './AttemptActionsMenu'
import { RetryIncorrectAnswersCard } from './RetryIncorrectAnswersCard'

const userId = UserId.make('10000000-0000-7000-8000-000000000001')
const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000002')

const attempt = Schema.decodeSync(MockExamAttempt)({
  id: '10000000-0000-7000-8000-000000000003',
  status: 'paused',
  earnedXp: 0,
  badges: [],
  startedAt: '2026-11-17T12:00:00.000Z',
  finishedAt: null,
  deadline: '2026-11-17T12:10:00.000Z',
  serverTime: '2026-11-17T12:00:00.000Z',
  endReason: null,
  retryOf: null,
  retryQuestionCount: 0,
  durationMinutes: 10,
  passThreshold: 1,
  questionCount: 1,
  pauseCount: 0,
  pauseSeconds: 0,
  sections: [{ position: 1, name: 'Prawo budowlane', questionCount: 1 }],
  questions: [{ position: 1, isAnswered: false, isFlagged: false }],
  result: null,
})

let respond: typeof fetch
let root: Root
let container: HTMLDivElement
let queryClient: QueryClient

beforeEach(() => {
  vi.stubGlobal('fetch', (...args: Parameters<typeof fetch>) => respond(...args))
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

const renderRoute = async (
  component: () => React.JSX.Element | null,
  initialEntry = `/pisemny/egzamin/podejscie/${attempt.id}/1`,
) => {
  const rootRoute = createRootRoute({ component: Outlet })
  const app = createRoute({ getParentRoute: () => rootRoute, id: '(app)' })
  const authenticated = createRoute({ getParentRoute: () => app, id: '_authenticated' })

  const onboarded = createRoute({
    getParentRoute: () => authenticated,
    id: '_onboarded',
    beforeLoad: () => ({ selectedPath: { id: pathId }, session: { user: { id: userId } } }),
  })

  const written = createRoute({ getParentRoute: () => onboarded, id: '_writtenValid' })

  const page = createRoute({
    getParentRoute: () => written,
    path: 'pisemny/egzamin/podejscie/$attemptId/$questionNumber',
    component,
    params: {
      parse: params => ({
        attemptId: MockExamAttemptId.make(params.attemptId),
        questionNumber: AttemptQuestionPosition.make(Number(params.questionNumber)),
      }),
    },
  })

  const summary = createRoute({
    getParentRoute: () => written,
    path: 'pisemny/egzamin/podejscie/$attemptId/podsumowanie',
    component,
    params: { parse: params => ({ attemptId: MockExamAttemptId.make(params.attemptId) }) },
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      app.addChildren([
        authenticated.addChildren([onboarded.addChildren([written.addChildren([page, summary])])]),
      ]),
    ]),
    history: createMemoryHistory({
      initialEntries: [initialEntry],
    }),
  })

  await router.load()
  await act(async () =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <Toaster>
          <RouterProvider router={router} />
        </Toaster>
      </QueryClientProvider>,
    ),
  )
}

const attemptOptions = mockExamAttemptQueryOptions(apiHttpClient, userId, {
  params: { qualificationPathId: pathId, attemptId: attempt.id },
})

const button = (name: string) => {
  const element = [...document.querySelectorAll('button')].find(
    button => button.textContent === name,
  )

  if (element === undefined) {
    throw new Error(`Missing button: ${name}`)
  }

  return element
}

const menuItem = (name: string) => {
  const element = [...document.querySelectorAll('[role="menuitem"]')].find(
    item => item.textContent === name,
  )

  if (element === undefined) {
    throw new Error(`Missing menu item: ${name}`)
  }

  return element
}

const chooseMenuItem = async (name: string) => {
  await act(async () =>
    document.querySelector<HTMLButtonElement>('[aria-label="Opcje egzaminu"]')?.click(),
  )
  await vi.waitFor(() => expect(menuItem(name)).toBeDefined())
  await act(async () => menuItem(name).dispatchEvent(new MouseEvent('click', { bubbles: true })))
}

it('prevents duplicate abandonment while pending and allows retry after a failed request', async () => {
  queryClient.setQueryData(attemptOptions.queryKey, attempt)
  const response = Promise.withResolvers<Response>()
  respond = () => response.promise
  await renderRoute(AttemptActionsMenu)
  await chooseMenuItem('Porzuć egzamin')
  await act(async () => button('Porzuć bez wyniku').click())
  await vi.waitFor(() => expect(button('Porzuć bez wyniku').disabled).toBe(true))

  await act(async () =>
    response.resolve(
      Response.json(
        Schema.encodeSync(InternalServerError)(
          new InternalServerError({ type: 'internal_server_error', message: 'Failure' }),
        ),
        { status: 500 },
      ),
    ),
  )
  await act(async () => {
    await vi.waitFor(() => expect(button('Porzuć bez wyniku').disabled).toBe(false))
  })
  expect(document.body.textContent).toContain('Nie udało się porzucić egzaminu. Spróbuj ponownie.')
})

it('reconciles a finish conflict and disables the abandonment action after refetching', async () => {
  queryClient.setQueryData(attemptOptions.queryKey, attempt)
  respond = (_input, init) =>
    Promise.resolve(
      init?.method === 'POST'
        ? Response.json(
            Schema.encodeSync(MockExamAttemptNotInProgress)(
              new MockExamAttemptNotInProgress({
                type: 'mock_exam_attempt_not_in_progress',
                message: 'Finished',
              }),
            ),
            { status: 409 },
          )
        : Response.json({ ...attempt, status: 'finished' }),
    )
  await renderRoute(AttemptActionsMenu)
  await chooseMenuItem('Porzuć egzamin')
  await act(async () => button('Porzuć bez wyniku').click())
  await act(async () => {
    await vi.waitFor(() =>
      expect(queryClient.getQueryData(attemptOptions.queryKey)?.status).toBe('finished'),
    )
  })
  expect(document.body.textContent).toContain('To podejście już się zakończyło.')
  await act(async () => button('Wróć do egzaminu').click())
  await act(async () =>
    document.querySelector<HTMLButtonElement>('[aria-label="Opcje egzaminu"]')?.click(),
  )
  await vi.waitFor(() =>
    expect(menuItem('Porzuć egzamin').hasAttribute('data-disabled')).toBe(true),
  )
})

const FinishButton = () => {
  const { finish } = useFinishAttemptMutation(attempt.id)

  return <button onClick={finish}>finish</button>
}

it('explains a refused finish and reloads the attempt that ended elsewhere', async () => {
  queryClient.setQueryData(attemptOptions.queryKey, attempt)
  respond = (_input, init) =>
    Promise.resolve(
      init?.method === 'POST'
        ? Response.json(
            Schema.encodeSync(MockExamAttemptNotInProgress)(
              new MockExamAttemptNotInProgress({
                type: 'mock_exam_attempt_not_in_progress',
                message: 'Abandoned',
              }),
            ),
            { status: 409 },
          )
        : Response.json({ ...attempt, status: 'abandoned' }),
    )
  await renderRoute(FinishButton)
  await act(async () => button('finish').click())
  await act(async () => {
    await vi.waitFor(() =>
      expect(queryClient.getQueryData(attemptOptions.queryKey)?.status).toBe('abandoned'),
    )
  })
  await vi.waitFor(() =>
    expect(document.body.textContent).toContain('To podejście już się zakończyło.'),
  )
})

const RefreshProgressButton = () => {
  const refreshProgress = useRefreshMockExamProgress(userId)

  return <button onClick={() => void refreshProgress(pathId, attempt.id)}>refresh</button>
}

it('marks the written progress of the path stale when an attempt ends', async () => {
  const progressKey = writtenStudyKeys.progress(userId, pathId)
  queryClient.setQueryData(progressKey, {})
  await renderRoute(RefreshProgressButton)
  await act(async () => button('refresh').click())

  expect(queryClient.getQueryState(progressKey)?.isInvalidated).toBe(true)
})

it('disables the retry action while starting and explains an unfinished attempt conflict', async () => {
  const response = Promise.withResolvers<Response>()

  respond = () => response.promise
  await renderRoute(
    () => <RetryIncorrectAnswersCard questionCount={QuestionCount.make(2)} />,
    `/pisemny/egzamin/podejscie/${attempt.id}/podsumowanie`,
  )
  await act(async () => button('Powtórz pytania').click())
  await vi.waitFor(() => expect(button('Powtórz pytania').disabled).toBe(true))

  await act(async () =>
    response.resolve(
      Response.json(
        Schema.encodeSync(MockExamRetryUnavailable)(
          new MockExamRetryUnavailable({
            type: 'mock_exam_retry_unavailable',
            message: 'An attempt is in progress.',
            reason: 'another-attempt-in-progress',
          }),
        ),
        { status: 409 },
      ),
    ),
  )
  await act(async () => {
    await vi.waitFor(() => expect(button('Powtórz pytania').disabled).toBe(false))
  })
  expect(document.body.textContent).toContain('Zakończ trwające podejście, aby rozpocząć powtórkę.')
})
