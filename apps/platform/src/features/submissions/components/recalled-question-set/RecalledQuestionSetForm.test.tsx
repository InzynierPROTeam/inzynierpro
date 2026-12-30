// @vitest-environment jsdom
import {
  UserExamGoal,
  UserQualificationPath,
} from '@inzpro/api-contracts/modules/preparation/responses'
import { SubmitRecalledQuestionSetPayload } from '@inzpro/api-contracts/modules/submissions/requests'
import { UserId } from '@inzpro/domain/modules/identity/user'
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

import { RecalledQuestionSetForm } from './RecalledQuestionSetForm'

const anyString: unknown = expect.any(String)

const userId = UserId.make('10000000-0000-7000-8000-000000000001')
const pathId = '10000000-0000-7000-8000-000000000002'
const sessionId = '90000000-0000-7000-8000-000000000001'
const chamberId = '51000000-0000-7000-8000-000000000007'

const goal = {
  version: 1,
  examSessionId: sessionId,
  sessionName: 'Sesja Wiosenna',
  sessionIsConfirmed: true,
  writtenAt: '2027-05-21T07:00:00.000Z',
  oralPlanningAt: '2027-06-14T07:00:00.000Z',
  oralExamDate: '2027-06-17T22:00:00.000Z',
  accessScope: 'both',
} satisfies typeof UserExamGoal.Encoded

const path = Schema.decodeSync(UserQualificationPath)({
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
  districtChamber: {
    id: chamberId,
    code: 'piib-mazowiecka',
    name: 'Mazowiecka Okręgowa Izba Inżynierów Budownictwa',
    shortName: 'MOIIB',
  },
  goal,
})

let respond: () => Response
let sent: Array<typeof SubmitRecalledQuestionSetPayload.Encoded>
let done: ReturnType<typeof vi.fn<() => void>>
let root: Root
let container: HTMLDivElement
let queryClient: QueryClient

beforeEach(() => {
  sent = []
  done = vi.fn<() => void>()
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init)
    const { pathname } = new URL(request.url)

    if (request.method === 'POST') {
      sent.push(
        Schema.decodeUnknownSync(Schema.toEncoded(SubmitRecalledQuestionSetPayload))(
          await request.json(),
        ),
      )

      return respond()
    }

    if (pathname.endsWith('/goals')) {
      return Response.json({ data: [goal], meta: { hasMore: false } })
    }

    return Response.json({ data: [path.districtChamber], meta: { hasMore: false } })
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

const renderForm = async () => {
  const rootRoute = createRootRoute({ component: Outlet })
  const app = createRoute({ getParentRoute: () => rootRoute, id: '(app)' })

  const authenticated = createRoute({
    getParentRoute: () => app,
    id: '_authenticated',
    beforeLoad: () => ({ session: { user: { id: userId } } }),
  })

  const page = createRoute({
    getParentRoute: () => authenticated,
    path: 'profil',
    component: () => (
      <Suspense>
        <RecalledQuestionSetForm
          paths={[path]}
          initialPath={path}
          onDone={done}
        />
      </Suspense>
    ),
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([app.addChildren([authenticated.addChildren([page])])]),
    history: createMemoryHistory({ initialEntries: ['/profil'] }),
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
  await vi.waitFor(() => expect(container.textContent).toContain('Izba okręgowa'))
}

const buttonNamed = (name: string) => {
  const button = [...container.querySelectorAll('button')].find(
    candidate => candidate.textContent?.trim() === name,
  )

  if (button === undefined) {
    throw new Error(`Missing button ${name}`)
  }

  return button
}

const click = (name: string) => act(async () => buttonNamed(name).click())

const chooseOption = async (label: string, index = 0) => {
  const options = [...container.querySelectorAll<HTMLElement>('[role="radio"]')].filter(
    candidate => candidate.textContent === label,
  )

  const option = options[index]

  if (option === undefined) {
    throw new Error(`Missing option ${label}`)
  }

  await act(async () => option.click())
}

const type = async (element: HTMLTextAreaElement | HTMLInputElement | undefined, value: string) => {
  if (element === undefined) {
    throw new Error('Missing field')
  }

  const prototype =
    element instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype

  await act(async () => {
    Object.getOwnPropertyDescriptor(prototype, 'value')?.set?.call(element, value)
    element.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

const questionTexts = () => [
  ...container.querySelectorAll<HTMLTextAreaElement>('textarea[data-slot=textarea]'),
]

const created = {
  type: 'recalled_question_set',
  id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6d',
  qualificationPathId: pathId,
  examSession: { id: sessionId, name: 'Sesja Wiosenna' },
  districtChamber: { id: chamberId, name: 'Mazowiecka Okręgowa Izba Inżynierów Budownictwa' },
  examPart: 'written',
  examDate: goal.writtenAt,
  items: [{ text: 'Pytanie', wordingCertainty: 'verbatim', note: null }],
  status: 'received',
  editorReply: null,
  createdAt: '2026-12-02T10:00:00.000Z',
}

it('asks for the text and wording certainty of every question before sending anything', async () => {
  respond = () => Response.json(created)
  await renderForm()
  await type(questionTexts()[0], '   ')
  await click('Wyślij pytania')

  await vi.waitFor(() =>
    expect(container.textContent).toContain('Wpisz treść zapamiętanego pytania.'),
  )
  expect(container.textContent).toContain('Zaznacz, jak dobrze pamiętasz to pytanie.')
  expect(sent).toEqual([])
  expect(done).not.toHaveBeenCalled()
})

it('sends the context prefilled from the path, goal and chamber with the trimmed questions', async () => {
  respond = () => Response.json(created)
  await renderForm()
  await type(questionTexts()[0], '  Omów zasady odbioru robót zanikających.  ')
  await chooseOption('Pamiętam dosłownie')
  await click('Kolejne pytanie')
  await type(questionTexts()[1], 'Jakie dokumenty wchodzą w skład dokumentacji budowy?')
  await chooseOption('Nie jestem pewien', 1)
  await type([...container.querySelectorAll('input')].at(-1), '  Pytanie drugiego członka.  ')
  await click('Wyślij pytania')

  await vi.waitFor(() => expect(done).toHaveBeenCalledOnce())
  expect(sent).toEqual([
    {
      submissionId: anyString,
      examSessionId: sessionId,
      districtChamberId: chamberId,
      examPart: 'written',
      examDate: '2027-05-21T07:00:00.000Z',
      items: [
        {
          text: 'Omów zasady odbioru robót zanikających.',
          wordingCertainty: 'verbatim',
          note: null,
        },
        {
          text: 'Jakie dokumenty wchodzą w skład dokumentacji budowy?',
          wordingCertainty: 'unsure',
          note: 'Pytanie drugiego członka.',
        },
      ],
    },
  ])
})

it('dates the oral part on the personal oral date', async () => {
  respond = () => Response.json({ ...created, examPart: 'oral' })
  await renderForm()
  await chooseOption('Egzamin ustny')
  await type(questionTexts()[0], 'Pytanie ustne.')
  await chooseOption('Pamiętam sens')
  await click('Wyślij pytania')

  await vi.waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0]).toMatchObject({ examPart: 'oral', examDate: '2027-06-17T22:00:00.000Z' })
})

it('stops adding questions at 20 per set', async () => {
  respond = () => Response.json(created)
  await renderForm()

  for (let added = 1; added < 20; added++) {
    await click('Kolejne pytanie')
  }

  expect(questionTexts()).toHaveLength(20)
  expect(buttonNamed('Kolejne pytanie').disabled).toBe(true)
  expect(container.textContent).toContain('Jeden zestaw może mieć maksymalnie 20 pytań.')
})
