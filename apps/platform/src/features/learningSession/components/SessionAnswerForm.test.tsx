// @vitest-environment jsdom
import {
  SessionAnswer,
  SessionQuestion,
  StudySession,
} from '@inzpro/api-contracts/modules/written-study/responses'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { endedStudySession } from '@inzpro/domain/modules/learning/study-session'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  sessionQueryOptions,
  sessionQuestionQueryOptions,
} from '@inzpro/queries/modules/written-study/queries'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useQuery } from '@tanstack/react-query'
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
import { afterEach, beforeEach, describe, expect, onTestFinished, test, vi } from 'vitest'
import { apiHttpClient } from '~platform/lib/api-client'
import { hydrateFromServer } from '~platform/test/hydrate-from-server'

import { SessionAnswerForm } from './SessionAnswerForm'

const userId = UserId.make('10000000-0000-7000-8000-000000000001')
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
    defaultOptions: { queries: { retry: false, staleTime: Infinity, enabled: false } },
  })
})

afterEach(async () => {
  await act(async () => root.unmount())
  queryClient.clear()
  container.remove()
  vi.unstubAllGlobals()
})

const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000002')

const question = Schema.decodeSync(SessionQuestion)({
  sessionId: '10000000-0000-7000-8000-000000000003',
  position: 1,
  questionId: '10000000-0000-7000-8000-000000000004',
  questionRevisionId: '10000000-0000-7000-8000-000000000005',
  body: 'Kto prowadzi dziennik budowy?',
  explanation: { content: paragraphs('Explanation'), assets: [] },
  references: [],
  answers: [
    { id: '10000000-0000-7000-8000-000000000006', text: 'Kierownik budowy', isCorrect: true },
  ],
  isWithdrawn: false,
  explanationOpenedAt: null,
  noteOpenedAt: null,
  answer: null,
  isFavorite: false,
  note: null,
})

const session = Schema.decodeSync(StudySession)({
  id: question.sessionId,
  kind: 'study',
  status: 'active',
  progress: { total: 2, answered: 0, skipped: 0, percent: 0, currentQuestion: 1 },
  createdAt: '2026-11-13T12:00:00.000Z',
  endedAt: null,
})

const params = {
  qualificationPathId: pathId,
  sessionId: question.sessionId,
  position: question.position,
}

const questionOptions = sessionQuestionQueryOptions(apiHttpClient, userId, { params })

const sessionOptions = sessionQueryOptions(apiHttpClient, userId, {
  params: { qualificationPathId: pathId, sessionId: session.id },
})

const AnswerForm = () => {
  const { data } = useQuery(questionOptions)

  return data == null ? null : <SessionAnswerForm question={data} />
}

const formPage = async (client = queryClient) => {
  const rootRoute = createRootRoute({ component: Outlet })
  const app = createRoute({ getParentRoute: () => rootRoute, id: '(app)' })
  const authenticated = createRoute({ getParentRoute: () => app, id: '_authenticated' })

  const onboarded = createRoute({
    getParentRoute: () => authenticated,
    id: '_onboarded',
    beforeLoad: () => ({ selectedPath: { id: pathId }, session: { user: { id: userId } } }),
  })

  const index = createRoute({ getParentRoute: () => onboarded, path: '/', component: AnswerForm })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      app.addChildren([authenticated.addChildren([onboarded.addChildren([index])])]),
    ]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

  await router.load()

  return (
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}

const renderForm = async () => {
  const page = await formPage()

  await act(async () => root.render(page))
}

const radio = (host: Element) => host.querySelector<HTMLElement>('[role="radio"]')!

const actions = (host: Element) =>
  [...host.querySelectorAll('form > button, form > a')].map(element => element.textContent)

const answered = {
  ...question,
  answer: Schema.decodeSync(SessionAnswer)({
    answerId: question.answers[0]!.id,
    isCorrect: true,
    isAssisted: false,
    answeredAt: '2026-11-13T12:00:00.000Z',
  }),
}

const endedSession: typeof session = { ...session, status: endedStudySession }

const skippedAll = {
  ...session,
  progress: { ...session.progress, skipped: QuestionCount.make(2) },
}

const withdrawn = { ...question, isWithdrawn: true }

const sessionResponse = (stored: typeof session) =>
  Response.json(Schema.encodeSync(StudySession)(stored))

const unreadableResponse = () => new Response(null, { status: 500 })

const hydrateForm = async (stored: typeof question, storedSession: typeof session) => {
  vi.stubGlobal('fetch', async () => sessionResponse(storedSession))
  const serverClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  onTestFinished(() => serverClient.clear())
  serverClient.setQueryData(questionOptions.queryKey, stored)
  queryClient.setQueryData(questionOptions.queryKey, stored)
  queryClient.setQueryData(sessionOptions.queryKey, storedSession)

  return hydrateFromServer({
    container,
    serverPage: await formPage(serverClient),
    browserPage: await formPage(),
  })
}

test.each([
  {
    state: 'an open question of an active session',
    stored: question,
    storedSession: session,
    isClosed: false,
    offered: ['Sprawdź'],
  },
  {
    state: 'an open question of an ended session',
    stored: question,
    storedSession: endedSession,
    isClosed: true,
    offered: ['Zobacz podsumowanie'],
  },
  {
    state: 'an answered question',
    stored: answered,
    storedSession: session,
    isClosed: true,
    offered: ['Następne pytanie'],
  },
])(
  'the server render of $state reads the session and hydrates',
  async ({ stored, storedSession, isClosed, offered }) => {
    const { host, server } = await hydrateForm(stored, storedSession)

    for (const rendered of [server, host]) {
      expect(radio(rendered).hasAttribute('data-disabled')).toBe(isClosed)
      expect(actions(rendered)).toEqual(offered)
    }
  },
)

test('the server render says when every remaining question was withdrawn', async () => {
  const { server } = await hydrateForm(answered, skippedAll)

  expect(server.textContent).toContain('Pozostałe pytania tej sesji zostały wycofane')
})

const unfinishedReads = [
  { read: 'is being read', respond: () => new Promise<Response>(() => {}), status: 'pending' },
  { read: 'cannot be read', respond: async () => unreadableResponse(), status: 'error' },
]

const knownWithoutSession = [
  { state: 'an open', stored: question, isClosed: false, offered: ['Sprawdź'], isNoticed: false },
  { state: 'a withdrawn', stored: withdrawn, isClosed: true, offered: [], isNoticed: true },
  { state: 'an answered', stored: answered, isClosed: true, offered: [], isNoticed: false },
]

describe.each(unfinishedReads)('while the session $read', ({ respond, status }) => {
  test.each(knownWithoutSession)(
    '$state question shows what it knows without the session',
    async ({ stored, isClosed, offered, isNoticed }) => {
      vi.stubGlobal('fetch', respond)
      queryClient.setQueryData(questionOptions.queryKey, stored)

      await renderForm()

      await vi.waitFor(() =>
        expect(queryClient.getQueryState(sessionOptions.queryKey)?.status).toBe(status),
      )
      await vi.waitFor(() => {
        expect(radio(container).hasAttribute('data-disabled')).toBe(isClosed)
        expect(actions(container)).toEqual(offered)
      })
      expect(container.textContent).toContain('Kierownik budowy')
      expect(container.textContent?.includes('To pytanie zostało wycofane')).toBe(isNoticed)
      expect(container.textContent).not.toContain('Nie udało się wczytać danych')
    },
  )
})

const readAgain = [
  {
    trigger: 'an invalidation',
    again: () =>
      act(async () => queryClient.invalidateQueries({ queryKey: sessionOptions.queryKey })),
  },
  {
    trigger: 'opening the question again',
    again: async () => {
      await act(async () => root.unmount())
      root = createRoot(container)
      await renderForm()
    },
  },
]

describe.each(readAgain)('a failed session read followed by $trigger', ({ again }) => {
  test.each([
    {
      state: 'closes an open question of a session that has ended',
      stored: question,
      storedSession: endedSession,
      isClosed: true,
      offered: ['Zobacz podsumowanie'],
      notice: '',
    },
    {
      state: 'offers the next question after an answered one',
      stored: answered,
      storedSession: session,
      isClosed: true,
      offered: ['Następne pytanie'],
      notice: '',
    },
    {
      state: 'says that every remaining question was withdrawn',
      stored: answered,
      storedSession: skippedAll,
      isClosed: true,
      offered: ['Zobacz podsumowanie'],
      notice: 'Pozostałe pytania tej sesji zostały wycofane',
    },
  ])('$state', async ({ stored, storedSession, isClosed, offered, notice }) => {
    let respond = unreadableResponse
    vi.stubGlobal('fetch', async () => respond())
    queryClient.setQueryDefaults(sessionOptions.queryKey, { enabled: true })
    queryClient.setQueryData(questionOptions.queryKey, stored)
    await renderForm()
    await vi.waitFor(() => {
      expect(queryClient.getQueryState(sessionOptions.queryKey)?.status).toBe('error')
      expect(queryClient.isFetching()).toBe(0)
    })

    respond = () => sessionResponse(storedSession)
    await again()

    await vi.waitFor(() => expect(actions(container)).toEqual(offered))
    expect(radio(container).hasAttribute('data-disabled')).toBe(isClosed)
    expect(container.textContent).toContain(notice)
  })
})

let responseXp = 0

test.each([0, 3])(
  'submitting an answer shows feedback only for positive XP: %s',
  async awardedXp => {
    responseXp = awardedXp
    vi.stubGlobal('fetch', async () =>
      Response.json({
        question: {
          ...question,
          answer: {
            answerId: question.answers[0]!.id,
            isCorrect: true,
            isAssisted: false,
            answeredAt: '2026-11-13T12:00:00.000Z',
          },
        },
        session,
        awardedXp: responseXp,
        rewards: { roundReward: null, badges: [] },
      }),
    )
    queryClient.setQueryData(questionOptions.queryKey, question)
    queryClient.setQueryData(sessionOptions.queryKey, session)
    await renderForm()
    expect(container.querySelector('[role="status"]')).toBeNull()
    await act(async () => {
      container.querySelector<HTMLButtonElement>('[role="radio"]')!.click()
    })
    await act(async () => {
      container
        .querySelector('form')!
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })
    await vi.waitFor(() =>
      expect(queryClient.getQueryData(questionOptions.queryKey)?.answer).not.toBeNull(),
    )
    await vi.waitFor(() => expect(queryClient.isMutating()).toBe(0))
    await vi.waitFor(() => {
      if (awardedXp === 0) {
        expect(container.querySelector('[role="status"]')).toBeNull()
      } else {
        expect(container.querySelector('[role="status"]')?.textContent).toBe('+3 cegiełki')
      }
    })
  },
)
