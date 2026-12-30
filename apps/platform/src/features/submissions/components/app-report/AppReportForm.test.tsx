// @vitest-environment jsdom
import { SubmitAppReportPayload } from '@inzpro/api-contracts/modules/submissions/requests'
import { RateLimitExceeded } from '@inzpro/api-contracts/utils/api-error'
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
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { AppReportForm } from './AppReportForm'

const anyString: unknown = expect.any(String)

const userId = UserId.make('10000000-0000-7000-8000-000000000001')

const created = {
  type: 'app_report',
  id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6c',
  category: 'idea',
  text: 'Tryb ciemny w czytniku.',
  pageUrl: `${window.location.origin}/zrodla?dokument=1`,
  status: 'received',
  editorReply: null,
  createdAt: '2026-12-01T10:00:00.000Z',
}

let respond: () => Response
let sent: Array<typeof SubmitAppReportPayload.Encoded>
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
        Schema.decodeUnknownSync(Schema.toEncoded(SubmitAppReportPayload))(await request.json()),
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

  const page = createRoute({
    getParentRoute: () => authenticated,
    path: 'zrodla',
    component: () => <AppReportForm onDone={done} />,
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([app.addChildren([authenticated.addChildren([page])])]),
    history: createMemoryHistory({ initialEntries: ['/zrodla?dokument=1'] }),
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

const chooseCategory = async (label: string) => {
  const option = [...container.querySelectorAll<HTMLElement>('[role="radio"]')].find(
    candidate => candidate.textContent === label,
  )

  if (option === undefined) {
    throw new Error(`Missing option ${label}`)
  }

  await act(async () => option.click())
}

const typeText = async (value: string) => {
  const textarea = container.querySelector('textarea')

  if (textarea === null) {
    throw new Error('Missing text field')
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

it('asks for a category and a description before sending anything', async () => {
  respond = () => Response.json(created)
  await renderForm()
  await submit()

  expect(container.textContent).toContain('Wybierz rodzaj zgłoszenia.')

  await chooseCategory('Pomysł')
  await typeText('   ')
  await submit()

  await vi.waitFor(() => expect(container.textContent).toContain('Opisz problem lub pomysł.'))
  expect(sent).toEqual([])
  expect(done).not.toHaveBeenCalled()
})

it('sends the category, the trimmed text and the page and version the learner never types', async () => {
  respond = () => Response.json(created)
  await renderForm()
  await chooseCategory('Pomysł')
  await typeText('  Tryb ciemny w czytniku.  ')
  await submit()

  await vi.waitFor(() => expect(done).toHaveBeenCalledOnce())
  expect(sent).toEqual([
    {
      submissionId: anyString,
      category: 'idea',
      text: 'Tryb ciemny w czytniku.',
      pageUrl: `${window.location.origin}/zrodla?dokument=1`,
      clientVersion: 'development',
    },
  ])
})

it('sends a report again under the same id until its content changes', async () => {
  respond = () => new Response(null, { status: 500 })
  await renderForm()
  await chooseCategory('Pomysł')
  await typeText('Tryb ciemny w czytniku.')
  await submit()
  await vi.waitFor(() => expect(sent).toHaveLength(1))
  await submit()
  await vi.waitFor(() => expect(sent).toHaveLength(2))
  await typeText('Tryb ciemny na telefonie.')
  await submit()
  await vi.waitFor(() => expect(sent).toHaveLength(3))

  const [first, resent, changed] = sent.map(report => report.submissionId)

  expect(resent).toBe(first)
  expect(changed).not.toBe(first)
})

it('tells the learner when today’s reports are used up and keeps the form open', async () => {
  respond = () =>
    Response.json(
      Schema.encodeSync(RateLimitExceeded)(
        new RateLimitExceeded({ type: 'rate_limit_exceeded', message: 'Too many' }),
      ),
      { status: 429 },
    )
  await renderForm()
  await chooseCategory('Błąd w aplikacji')
  await typeText('Nie działa przycisk.')
  await submit()

  await vi.waitFor(() =>
    expect(document.body.textContent).toContain(
      'Wysłano dziś zbyt wiele zgłoszeń. Spróbuj ponownie jutro.',
    ),
  )
  expect(done).not.toHaveBeenCalled()
})
