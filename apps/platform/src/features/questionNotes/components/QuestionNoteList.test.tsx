// @vitest-environment jsdom
import { UserId } from '@inzpro/domain/modules/identity/user'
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
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { QuestionNoteList } from './QuestionNoteList'

const userId = UserId.make('10000000-0000-4000-8000-000000000001')
const pathId = '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b60'

const statute = {
  id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5c01',
  abbreviation: 'PB',
  title: 'Prawo budowlane',
}

const firstQuestionId = '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b01'
const secondQuestionId = '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b02'

type Note = { questionId: string; text: string; isWithdrawn?: boolean }

let notes: Array<Note>
let sent: Array<{ method: string; path: string; body: unknown }>
let root: Root
let container: HTMLDivElement
let queryClient: QueryClient

const noteOf = (text: string) => ({
  text,
  updatedAt: '2026-12-01T10:00:00.000Z',
  refersToEarlierWording: false,
})

beforeEach(() => {
  notes = [
    { questionId: firstQuestionId, text: 'Termin liczy się od doręczenia.' },
    { questionId: secondQuestionId, text: 'Wypisać wyjątki na fiszkę.' },
  ]
  sent = []
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init)
    const { pathname } = new URL(request.url)
    const body: unknown = request.method === 'PUT' ? await request.json() : null
    sent.push({ method: request.method, path: pathname, body })

    if (pathname.includes('/notes/')) {
      const questionId = pathname.split('/').at(-1)!

      if (request.method === 'DELETE') {
        notes = notes.filter(note => note.questionId !== questionId)

        return Response.json({ questionId, note: null })
      }

      const { text } = Schema.decodeUnknownSync(Schema.Struct({ text: Schema.String }))(body)
      notes = [{ questionId, text }, ...notes.filter(note => note.questionId !== questionId)]

      return Response.json({ questionId, note: noteOf(text) })
    }

    return Response.json({
      data: notes.map(note => ({
        questionId: note.questionId,
        isWithdrawn: note.isWithdrawn ?? false,
        body: `Pytanie ${note.questionId.slice(-2)}`,
        document: statute,
        isFavorite: note.questionId === firstQuestionId,
        note: noteOf(note.text),
      })),
      meta: { hasMore: false },
    })
  })
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('scrollTo', () => undefined)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
})

afterEach(async () => {
  await act(async () => root.unmount())
  queryClient.clear()
  container.remove()
  vi.unstubAllGlobals()
})

const renderList = async () => {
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
    path: 'pisemny/notatki',
    component: QuestionNoteList,
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      app.addChildren([authenticated.addChildren([onboarded.addChildren([page])])]),
    ]),
    history: createMemoryHistory({ initialEntries: ['/pisemny/notatki'] }),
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

const listedNotes = () =>
  [...container.querySelectorAll('li')].map(item => [
    item.querySelector('a')?.textContent,
    item.textContent,
  ])

const firstItemButton = (name: string) =>
  [...(container.querySelector('li')?.querySelectorAll('button') ?? [])].find(button =>
    button.textContent?.includes(name),
  )

const dialogButton = (name: string) =>
  [...document.body.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find(
    button => button.textContent === name,
  )

test('notes are listed with their question, favourite mark and text', async () => {
  await renderList()

  await vi.waitFor(() =>
    expect(listedNotes()).toEqual([
      ['Pytanie 01', expect.stringContaining('Termin liczy się od doręczenia.')],
      ['Pytanie 02', expect.stringContaining('Wypisać wyjątki na fiszkę.')],
    ]),
  )
  expect(listedNotes().map(([, text]) => text?.includes('W ulubionych'))).toEqual([true, false])
})

test('an edited note shows its new text at the top of the list', async () => {
  await renderList()
  await vi.waitFor(() => expect(listedNotes()).toHaveLength(2))

  const lastItemEdit = [...container.querySelectorAll('li')].at(-1)?.querySelectorAll('button')[0]

  await act(async () => lastItemEdit?.click())

  const textarea = await vi.waitFor(() => {
    const field = document.body.querySelector('textarea')

    expect(field).not.toBeNull()

    return field!
  })

  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(
      textarea,
      'Wyjątki są w art. 29.',
    )
    textarea.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await act(async () => dialogButton('Zapisz notatkę')?.click())

  await vi.waitFor(() =>
    expect(listedNotes()).toEqual([
      ['Pytanie 02', expect.stringContaining('Wyjątki są w art. 29.')],
      ['Pytanie 01', expect.stringContaining('Termin liczy się od doręczenia.')],
    ]),
  )
  expect(sent).toContainEqual({
    method: 'PUT',
    path: `/api/v1/study/paths/${pathId}/notes/${secondQuestionId}`,
    body: { text: 'Wyjątki są w art. 29.' },
  })
})

test('saving an empty text deletes the note and removes it from the list', async () => {
  await renderList()
  await vi.waitFor(() => expect(listedNotes()).toHaveLength(2))

  await act(async () => firstItemButton('Edytuj')?.click())

  const textarea = await vi.waitFor(() => {
    const field = document.body.querySelector('textarea')

    expect(field).not.toBeNull()

    return field!
  })

  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(textarea, '')
    textarea.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await act(async () => dialogButton('Zapisz notatkę')?.click())

  await vi.waitFor(() =>
    expect(listedNotes()).toEqual([
      ['Pytanie 02', expect.stringContaining('Wypisać wyjątki na fiszkę.')],
    ]),
  )
  expect(sent).toContainEqual({
    method: 'DELETE',
    path: `/api/v1/study/paths/${pathId}/notes/${firstQuestionId}`,
    body: null,
  })
})

test('a note on a withdrawn question opens no card and cannot be edited, but can be deleted', async () => {
  notes = [
    { questionId: firstQuestionId, text: 'Termin liczy się od doręczenia.', isWithdrawn: true },
  ]

  await renderList()
  await vi.waitFor(() => expect(container.textContent).toContain('Pytanie wycofane'))

  expect(container.querySelector('li a')).toBeNull()
  expect(firstItemButton('Edytuj notatkę')).toBeUndefined()

  await act(async () => firstItemButton('Usuń notatkę')?.click())
  await vi.waitFor(() => expect(dialogButton('Usuń notatkę')).toBeDefined())
  await act(async () => dialogButton('Usuń notatkę')?.click())

  await vi.waitFor(() => expect(container.textContent).toContain('Brak notatek'))
})

test('a failed load offers a retry that brings the notes back', async () => {
  const working = fetch

  vi.stubGlobal('fetch', async () => new Response(null, { status: 500 }))
  await renderList()
  await vi.waitFor(() => expect(container.textContent).toContain('Nie udało się wczytać notatek'))

  vi.stubGlobal('fetch', working)

  const retry = [...container.querySelectorAll('button')].find(
    button => button.textContent === 'Spróbuj ponownie',
  )

  await act(async () => retry?.click())
  await vi.waitFor(() => expect(listedNotes()).toHaveLength(2))
})
