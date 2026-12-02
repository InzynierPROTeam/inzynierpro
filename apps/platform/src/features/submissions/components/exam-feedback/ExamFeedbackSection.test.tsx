// @vitest-environment jsdom
import {
  UserExamGoal,
  UserQualificationPath,
} from '@inzpro/api-contracts/modules/preparation/responses'
import type { SaveExamFeedbackPayload } from '@inzpro/api-contracts/modules/submissions/requests'
import type { ExamFeedback } from '@inzpro/api-contracts/modules/submissions/responses'
import { UserId } from '@inzpro/domain/modules/identity/user'
import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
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
import { act, Suspense } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { ExamFeedbackSearch } from '../../validation'
import { ExamFeedbackSection } from './ExamFeedbackSection'

const userId = UserId.make('10000000-0000-4000-8000-000000000001')
const pathId = '10000000-0000-4000-8000-000000000002'
const sessionId = '90000000-0000-4000-8000-000000000017'

const goal = {
  version: 1,
  examSessionId: sessionId,
  sessionName: 'Sesja Nadzwyczajna',
  sessionIsConfirmed: true,
  writtenAt: '2026-11-06T07:00:00.000Z',
  oralPlanningAt: '2026-11-20T07:00:00.000Z',
  oralExamDate: '2026-11-17T23:00:00.000Z',
  accessScope: 'both',
} satisfies typeof UserExamGoal.Encoded

const selectedPath = Schema.decodeSync(UserQualificationPath)({
  id: pathId,
  name: 'Konstrukcyjno-budowlana — kierowanie robotami bez ograniczeń',
  specialization: {
    id: '60000000-0000-4000-8000-000000000001',
    code: 'konstrukcyjno-budowlana',
    name: 'Konstrukcyjno-budowlana',
    description: null,
  },
  qualificationKind: {
    id: '70000000-0000-4000-8000-000000000001',
    code: 'kierowanie',
    name: 'Do kierowania robotami budowlanymi',
  },
  qualificationScope: {
    id: '80000000-0000-4000-8000-000000000001',
    code: 'bez-ograniczen',
    name: 'Bez ograniczeń',
  },
  accessScope: 'both',
  version: 1,
  archived: false,
  generalChamberId: '50000000-0000-4000-8000-000000000001',
  districtChamber: null,
  goal,
})

const unanswered = {
  declaredResult: null,
  difficulty: null,
  usefulness: null,
  npsScore: null,
  opinion: null,
  opinionQuoteConsent: false,
  suggestions: null,
}

const partOf = (examPart: ExamPart, isAfterExam: boolean): typeof ExamFeedback.Encoded => ({
  examPart,
  examSession: { id: sessionId, name: 'Sesja Nadzwyczajna' },
  isAfterExam,
  isDismissed: false,
  answers: unanswered,
})

let saved: Array<{ readonly url: string; readonly body: typeof SaveExamFeedbackPayload.Encoded }>
let root: Root
let container: HTMLDivElement
let queryClient: QueryClient

beforeEach(() => {
  saved = []
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init)
    const { pathname } = new URL(request.url)

    if (request.method === 'PUT') {
      const body: typeof SaveExamFeedbackPayload.Encoded = await request.json()
      saved.push({ url: pathname, body })

      return Response.json({
        ...partOf(pathname.endsWith('/oral') ? 'oral' : 'written', true),
        answers: body.answers,
      })
    }

    if (pathname.endsWith('/exam-feedback')) {
      return Response.json({ parts: [partOf('written', false), partOf('oral', true)] })
    }

    if (pathname.endsWith('/goals')) {
      return Response.json({ data: [goal], meta: { hasMore: false } })
    }

    return Response.json({ data: [], meta: { hasMore: false } })
  })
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

const openSurvey = async (url: string) => {
  const rootRoute = createRootRoute({ component: Outlet })
  const app = createRoute({ getParentRoute: () => rootRoute, id: '(app)' })

  const authenticated = createRoute({
    getParentRoute: () => app,
    id: '_authenticated',
    beforeLoad: () => ({ session: { user: { id: userId } } }),
  })

  const onboarded = createRoute({
    getParentRoute: () => authenticated,
    id: '_onboarded',
    beforeLoad: () => ({ selectedPath }),
  })

  const start = createRoute({ getParentRoute: () => onboarded, path: 'start' })

  const page = createRoute({
    getParentRoute: () => onboarded,
    path: 'ankieta-po-egzaminie',
    validateSearch: Schema.toStandardSchemaV1(ExamFeedbackSearch),
    component: () => (
      <Suspense>
        <ExamFeedbackSection />
      </Suspense>
    ),
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      app.addChildren([authenticated.addChildren([onboarded.addChildren([start, page])])]),
    ]),
    history: createMemoryHistory({ initialEntries: [url] }),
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
  await vi.waitFor(() => expect(document.body.textContent).toMatch(/Krok \d z 4/))

  return router
}

const buttonNamed = (name: string) => {
  const button = [...document.body.querySelectorAll('button')].find(
    candidate => candidate.textContent?.trim() === name,
  )

  if (button === undefined) {
    throw new Error(`Missing button ${name}`)
  }

  return button
}

const click = async (name: string) => {
  await act(async () => buttonNamed(name).click())
}

const chooseLabel = async (label: string) => {
  const option = [...document.body.querySelectorAll('label')].find(
    candidate => candidate.textContent?.trim() === label,
  )

  if (option === undefined) {
    throw new Error(`Missing option ${label}`)
  }

  await act(async () => option.click())
}

const typeInto = async (id: string, value: string) => {
  const element = await vi.waitFor(() => {
    const found = document.getElementById(id)

    if (!(found instanceof HTMLTextAreaElement)) {
      throw new Error(`Missing text area ${id}`)
    }

    return found
  })

  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(
      element,
      value,
    )
    element.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

const isChecked = (id: string) => {
  const radio = document.getElementById(id)

  return radio instanceof HTMLInputElement ? radio.checked : radio?.hasAttribute('data-checked')
}

const stepShows = (text: string) =>
  vi.waitFor(() => expect(document.body.textContent).toContain(text))

it('opens on the part whose exam has taken place', async () => {
  await openSurvey('/ankieta-po-egzaminie')

  expect(document.body.textContent).toContain('Egzamin ustny, Sesja Nadzwyczajna')
})

it('saves the answers given so far as the learner goes and lets every question be skipped', async () => {
  const router = await openSurvey('/ankieta-po-egzaminie?egzamin=written')

  await chooseLabel('Jeszcze nie wiem')
  await vi.waitFor(() => expect(saved).toHaveLength(1))
  expect(saved[0]).toEqual({
    url: `/api/v1/submissions/paths/${pathId}/exam-feedback/written`,
    body: { examSessionId: sessionId, answers: { ...unanswered, declaredResult: 'pending' } },
  })

  await click('Dalej')
  await stepShows('Krok 2 z 4')
  expect(router.state.location.search).toEqual({ egzamin: 'written', krok: 2 })
  await click('Dalej')
  await stepShows('Krok 3 z 4')
  await chooseLabel('9')
  await click('Dalej')
  await typeInto('exam-feedback-opinion', '  Dobre opracowania pytań.  ')
  await click('Zakończ')

  await stepShows('Dziękujemy za odpowiedzi!')
  expect(saved.at(-1)?.body.answers).toEqual({
    ...unanswered,
    declaredResult: 'pending',
    npsScore: 9,
    opinion: 'Dobre opracowania pytań.',
  })
})

it('never saves unchanged answers again', async () => {
  await openSurvey('/ankieta-po-egzaminie?egzamin=written')

  await click('Dalej')
  await stepShows('Krok 2 z 4')
  await click('Wstecz')
  await stepShows('Krok 1 z 4')

  expect(saved).toEqual([])
})

it('ends with the recalled question form prefilled for the same exam part', async () => {
  await openSurvey('/ankieta-po-egzaminie?egzamin=oral&krok=4')

  await click('Zakończ')
  await stepShows('Dziękujemy za odpowiedzi!')
  await click('Dodaj zapamiętane pytania')

  await stepShows('Pytania z Twojego egzaminu')
  await vi.waitFor(() => expect(isChecked('recalled-set-part-oral')).toBe(true))
  expect(isChecked('recalled-set-part-written')).toBe(false)
})
