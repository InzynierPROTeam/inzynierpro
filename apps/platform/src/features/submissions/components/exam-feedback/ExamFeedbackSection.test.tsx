// @vitest-environment jsdom
import {
  UserExamGoal,
  UserQualificationPath,
} from '@inzpro/api-contracts/modules/preparation/responses'
import { SaveExamFeedbackPayload } from '@inzpro/api-contracts/modules/submissions/requests'
import type { ExamFeedback } from '@inzpro/api-contracts/modules/submissions/responses'
import { UserId } from '@inzpro/domain/modules/identity/user'
import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import {
  type ExamFeedbackStep,
  examFeedbackStepValues,
} from '@inzpro/domain/modules/submissions/exam-feedback'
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

const userId = UserId.make('10000000-0000-7000-8000-000000000001')
const pathId = '10000000-0000-7000-8000-000000000002'
const sessionId = '90000000-0000-7000-8000-000000000017'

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
    id: '60000000-0000-7000-8000-000000000001',
    code: 'konstrukcyjno-budowlana',
    name: 'Konstrukcyjno-budowlana',
    description: null,
  },
  qualificationKind: {
    id: '70000000-0000-7000-8000-000000000001',
    code: 'kierowanie',
    name: 'Do kierowania robotami budowlanymi',
  },
  qualificationScope: {
    id: '80000000-0000-7000-8000-000000000001',
    code: 'bez-ograniczen',
    name: 'Bez ograniczeń',
  },
  accessScope: 'both',
  version: 1,
  archived: false,
  generalChamberId: '50000000-0000-7000-8000-000000000001',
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

const partOf = (
  examPart: ExamPart,
  overrides: Partial<typeof ExamFeedback.Encoded> = {},
): typeof ExamFeedback.Encoded => ({
  examPart,
  examSession: { id: sessionId, name: 'Sesja Nadzwyczajna' },
  isAfterExam: true,
  isDismissed: false,
  isCompleted: false,
  nextStep: 'result',
  answers: unanswered,
  ...overrides,
})

const stepAfter = (step: ExamFeedbackStep) =>
  examFeedbackStepValues[examFeedbackStepValues.indexOf(step) + 1] ?? 'result'

let parts: Array<typeof ExamFeedback.Encoded>
let saved: Array<{ readonly url: string; readonly body: typeof SaveExamFeedbackPayload.Encoded }>
let root: Root
let container: HTMLDivElement
let queryClient: QueryClient

beforeEach(() => {
  parts = [partOf('written'), partOf('oral', { isAfterExam: false })]
  saved = []
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init)
    const { pathname } = new URL(request.url)

    if (request.method === 'PUT') {
      const body: typeof SaveExamFeedbackPayload.Encoded = Schema.decodeUnknownSync(
        Schema.toEncoded(SaveExamFeedbackPayload),
      )(await request.json())

      saved.push({ url: pathname, body })

      return Response.json({
        ...partOf(pathname.endsWith('/oral') ? 'oral' : 'written', {
          answers: body.answers,
          nextStep: stepAfter(body.step),
          isCompleted: body.step === 'opinion',
        }),
        rewards: { badges: [], roundReward: null },
      })
    }

    if (pathname.endsWith('/exam-feedback')) {
      return Response.json({ parts })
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

const openSurvey = async (url: string, shows: string) => {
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

  const recalled = createRoute({ getParentRoute: () => authenticated, path: 'pytania-z-egzaminu' })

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
      app.addChildren([authenticated.addChildren([recalled, onboarded.addChildren([page])])]),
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
  await screenShows(shows)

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

const chooseOption = async (label: string) => {
  const option = [...document.body.querySelectorAll('[role="radio"]')].find(
    candidate => candidate.textContent === label,
  )

  if (!(option instanceof HTMLElement)) {
    throw new Error(`Missing option ${label}`)
  }

  await act(async () => option.click())
}

const typeInto = async (id: string, value: string) => {
  const element = document.getElementById(id)

  if (!(element instanceof HTMLTextAreaElement)) {
    throw new Error(`Missing text area ${id}`)
  }

  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(
      element,
      value,
    )
    element.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

const screenShows = (text: string) =>
  vi.waitFor(() => expect(document.body.textContent).toContain(text))

it('asks which exam the survey is about when both parts have taken place', async () => {
  parts = [partOf('written', { isCompleted: true }), partOf('oral', { nextStep: 'nps' })]
  const router = await openSurvey('/ankieta-po-egzaminie', 'Którego egzaminu dotyczy ankieta?')

  await click('Dalej')

  await screenShows('Jak bardzo prawdopodobne jest, że polecisz InżynierPRO znajomemu?')
  expect(router.state.location.search).toEqual({ egzamin: 'oral' })
})

it('opens the only part after the exam without asking and never offers a part still ahead', async () => {
  await openSurvey('/ankieta-po-egzaminie?egzamin=oral', 'Jaki jest wynik Twojego egzaminu?')

  expect(document.body.textContent).toContain('Egzamin pisemny, Sesja Nadzwyczajna')
})

it('saves each step only once it is confirmed and lets a step be skipped', async () => {
  const router = await openSurvey(
    '/ankieta-po-egzaminie?egzamin=written',
    'Jaki jest wynik Twojego egzaminu?',
  )

  buttonNamed('Pomiń')
  await chooseOption('Jeszcze nie wiem')
  expect(saved).toEqual([])

  await click('Dalej')
  await screenShows('Jak trudny był egzamin?')
  expect(saved).toEqual([
    {
      url: `/api/v1/submissions/paths/${pathId}/exam-feedback/written`,
      body: {
        examSessionId: sessionId,
        step: 'result',
        answers: { ...unanswered, declaredResult: 'pending' },
      },
    },
  ])
  expect(router.state.location.search).toEqual({ egzamin: 'written', krok: 2 })

  await click('Pomiń')
  await screenShows('Jak bardzo pomogła Ci platforma?')
  expect(saved.at(-1)?.body).toMatchObject({
    step: 'difficulty',
    answers: { ...unanswered, declaredResult: 'pending' },
  })
})

it('resumes on the step the backend says comes next', async () => {
  parts = [partOf('written', { nextStep: 'opinion' })]
  await openSurvey('/ankieta-po-egzaminie', 'Twoja opinia o platformie')

  expect(document.body.textContent).toContain('Krok 5')
})

it('ends with a single link to the recalled questions of the same exam part', async () => {
  parts = [partOf('oral', { nextStep: 'opinion' })]
  await openSurvey('/ankieta-po-egzaminie', 'Twoja opinia o platformie')

  await typeInto('exam-feedback-opinion', '  Dobre opracowania pytań.  ')
  await click('Zakończ')

  await screenShows('Dziękujemy za odpowiedzi!')
  expect(saved.at(-1)?.body).toMatchObject({
    step: 'opinion',
    answers: { ...unanswered, opinion: 'Dobre opracowania pytań.' },
  })

  const links = [...document.querySelectorAll('main a, section a')].filter(link =>
    link.textContent?.includes('Dodaj zapamiętane pytania'),
  )

  expect(links.map(link => link.getAttribute('href'))).toEqual(['/pytania-z-egzaminu?egzamin=oral'])
})

it('tells the learner to come back after the exam when no part has taken place', async () => {
  parts = [partOf('written', { isAfterExam: false })]
  await openSurvey('/ankieta-po-egzaminie', 'Ankieta będzie dostępna po egzaminie')
})
