// @vitest-environment jsdom
import {
  QuestionAlreadyReported,
  QuestionReportTargetNotFound,
} from '@inzpro/api-contracts/modules/submissions/errors'
import { ReportQuestionPayload } from '@inzpro/api-contracts/modules/submissions/requests'
import { Uuid } from '@inzpro/domain/common/id'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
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
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { QuestionReportForm } from './QuestionReportForm'

const userId = UserId.make('10000000-0000-7000-8000-000000000001')
const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000002')
const revisionId = QuestionRevisionId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a')
const sessionId = Uuid.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6b')

const created = {
  type: 'question_report',
  id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6c',
  qualificationPathId: pathId,
  kind: 'other',
  question: { kind: 'written_question', revisionId, text: 'Pytanie' },
  comment: 'Brakuje rysunku.',
  location: 'review',
  status: 'received',
  editorReply: null,
  createdAt: '2026-12-01T10:00:00.000Z',
}

let respond: () => Response
let sent: Array<typeof ReportQuestionPayload.Encoded>
let done: ReturnType<typeof vi.fn<() => void>>
let root: Root
let container: HTMLDivElement
let queryClient: QueryClient

beforeEach(() => {
  sent = []
  done = vi.fn<() => void>()
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init)

    if (request.method === 'POST') {
      sent.push(
        Schema.decodeUnknownSync(Schema.toEncoded(ReportQuestionPayload))(await request.json()),
      )
    }

    return respond()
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

  const onboarded = createRoute({
    getParentRoute: () => authenticated,
    id: '_onboarded',
    beforeLoad: () => ({ selectedPath: { id: pathId } }),
  })

  const page = createRoute({
    getParentRoute: () => onboarded,
    path: 'pisemny',
    component: () => (
      <QuestionReportForm
        target={{ kind: 'written_question', revisionId }}
        location="review"
        locationId={sessionId}
        onDone={done}
      />
    ),
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      app.addChildren([authenticated.addChildren([onboarded.addChildren([page])])]),
    ]),
    history: createMemoryHistory({ initialEntries: ['/pisemny'] }),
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

const chooseKind = async (label: string) => {
  const option = [...container.querySelectorAll<HTMLElement>('[role="radio"]')].find(
    candidate => candidate.textContent === label,
  )

  if (option === undefined) {
    throw new Error(`Missing option ${label}`)
  }

  await act(async () => option.click())
}

const typeComment = async (value: string) => {
  const textarea = container.querySelector('textarea')

  if (textarea === null) {
    throw new Error('Missing comment field')
  }

  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(
      textarea,
      value,
    )
    textarea.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

const submit = async () => {
  const button = [...container.querySelectorAll('button')].find(
    candidate => candidate.textContent === 'Wyślij zgłoszenie',
  )

  if (button === undefined) {
    throw new Error('Missing submit button')
  }

  await act(async () => button.click())
}

it('asks for a kind and, for another problem, a comment before sending anything', async () => {
  respond = () => Response.json(created)
  await renderForm()
  await submit()

  expect(container.textContent).toContain('Wybierz rodzaj problemu.')

  await chooseKind('Inny problem')
  await typeComment('   ')
  await submit()

  await vi.waitFor(() =>
    expect(container.textContent).toContain('Opisz krótko, na czym polega problem.'),
  )
  expect(sent).toEqual([])
  expect(done).not.toHaveBeenCalled()
})

it('sends the chosen kind, the trimmed comment and the context the learner never types', async () => {
  respond = () => Response.json(created)
  await renderForm()
  await chooseKind('Inny problem')
  await typeComment('  Brakuje rysunku.  ')
  await submit()

  await vi.waitFor(() => expect(done).toHaveBeenCalledOnce())
  expect(sent).toEqual([
    {
      target: { kind: 'written_question', revisionId },
      kind: 'other',
      comment: 'Brakuje rysunku.',
      location: 'review',
      locationId: sessionId,
      clientVersion: 'development',
    },
  ])
})

it('sends no comment when the learner leaves it empty', async () => {
  respond = () => Response.json({ ...created, kind: 'wrong_answer', comment: null })
  await renderForm()
  await chooseKind('Błędna odpowiedź')
  await submit()

  await vi.waitFor(() => expect(done).toHaveBeenCalledOnce())
  expect(sent[0]).toMatchObject({ kind: 'wrong_answer', comment: null })
})

it('tells the learner a problem was already reported and keeps the form open', async () => {
  respond = () =>
    Response.json(
      Schema.encodeSync(QuestionAlreadyReported)(
        new QuestionAlreadyReported({ type: 'question_already_reported', message: 'Reported' }),
      ),
      { status: 409 },
    )
  await renderForm()
  await chooseKind('Błędna odpowiedź')
  await submit()

  await vi.waitFor(() =>
    expect(document.body.textContent).toContain(
      'Ten problem z pytaniem został już przez Ciebie zgłoszony.',
    ),
  )
  expect(done).not.toHaveBeenCalled()
})

it('explains that the reported question is no longer available', async () => {
  respond = () =>
    Response.json(
      Schema.encodeSync(QuestionReportTargetNotFound)(
        new QuestionReportTargetNotFound({
          type: 'question_report_target_not_found',
          message: 'Gone',
        }),
      ),
      { status: 404 },
    )
  await renderForm()
  await chooseKind('Błędna odpowiedź')
  await submit()

  await vi.waitFor(() =>
    expect(document.body.textContent).toContain(
      'Tego pytania nie można już zgłosić. Odśwież stronę.',
    ),
  )
})
