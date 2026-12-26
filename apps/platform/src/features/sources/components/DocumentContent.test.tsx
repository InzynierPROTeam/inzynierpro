// @vitest-environment jsdom
import {
  DocumentQuestionCountsResponse,
  DocumentSection,
  LinkedOralQuestionsResponse,
  LinkedWrittenQuestionsResponse,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  documentQuestionCountsQueryOptions,
  linkedOralQuestionsInfiniteQueryOptions,
  linkedWrittenQuestionsInfiniteQueryOptions,
} from '@inzpro/queries/modules/learning-content/queries'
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
import { createRoot, hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from 'vitest'
import { apiHttpClient } from '~platform/lib/api-client'

import { ReferenceDocumentSearch } from '../validation'
import { DocumentContent } from './DocumentContent'

const userId = UserId.make('10000000-0000-7000-8000-000000000001')
const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000002')
const code = ReferenceDocumentCode.make('prawo-budowlane')

let root: Root
let container: HTMLDivElement
let queryClient: QueryClient
let scrolledTo: Array<string>

beforeEach(() => {
  scrolledTo = []
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('scrollTo', () => undefined)
  Element.prototype.scrollIntoView = function (this: Element) {
    scrolledTo.push(this.id)
  }

  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })
  queryClient.setQueryData(
    documentQuestionCountsQueryOptions(apiHttpClient, userId, {
      query: {},
      params: { qualificationPathId: pathId, code },
    }).queryKey,
    Schema.decodeSync(DocumentQuestionCountsResponse)({
      units: [{ address: 'art:17/pkt:2', writtenQuestionCount: 2, oralQuestionCount: 1 }],
    }),
  )
})

afterEach(async () => {
  await act(async () => root.unmount())
  queryClient.clear()
  container.remove()
  vi.unstubAllGlobals()
})

const text = (value: string) => ({
  content: {
    version: 1,
    doc: {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: value }] }],
    },
  },
  assets: [],
})

const sections = Schema.decodeSync(Schema.Array(DocumentSection))([
  {
    address: 'rozdz:2',
    parentAddress: null,
    title: 'Uczestnicy procesu budowlanego',
    marker: 'Rozdział 2',
    status: 'in_force',
    content: null,
  },
  {
    address: 'art:17',
    parentAddress: 'rozdz:2',
    title: null,
    marker: 'Art. 17.',
    status: 'in_force',
    content: text('Uczestnikami procesu budowlanego są:'),
  },
  {
    address: 'art:17/pkt:1',
    parentAddress: 'art:17',
    title: null,
    marker: '1)',
    status: 'in_force',
    content: text('inwestor;'),
  },
  {
    address: 'art:17/pkt:2',
    parentAddress: 'art:17',
    title: null,
    marker: '2)',
    status: 'in_force',
    content: text('inspektor nadzoru inwestorskiego;'),
  },
  {
    address: 'art:18',
    parentAddress: 'rozdz:2',
    title: null,
    marker: 'Art. 18.',
    status: 'in_force',
    content: null,
  },
  {
    address: 'art:18/ust:1',
    parentAddress: 'art:18',
    title: null,
    marker: '1.',
    status: 'in_force',
    content: text('Do obowiązków inwestora należy zapewnienie:'),
  },
  {
    address: 'art:18/ust:1/pkt:1',
    parentAddress: 'art:18/ust:1',
    title: null,
    marker: '1)',
    status: 'in_force',
    content: text('opracowania projektu,'),
  },
  {
    address: 'art:18/ust:1/txt:1',
    parentAddress: 'art:18/ust:1',
    title: null,
    marker: null,
    status: 'in_force',
    content: text('– przez osoby o odpowiednich kwalifikacjach zawodowych.'),
  },
  {
    address: 'art:18/ust:2',
    parentAddress: 'art:18',
    title: null,
    marker: '2.',
    status: 'repealed',
    content: text('(uchylony)'),
  },
  {
    address: 'art:29a',
    parentAddress: 'rozdz:2',
    title: null,
    marker: 'Art. 29a.',
    status: 'in_force',
    content: text('Treść artykułu z indeksem.'),
  },
  {
    address: 'par:68',
    parentAddress: null,
    title: null,
    marker: '§ 68.',
    status: 'in_force',
    content: {
      content: {
        version: 1,
        doc: {
          type: 'doc',
          content: [
            {
              type: 'table',
              content: [
                {
                  type: 'tableRow',
                  content: [
                    {
                      type: 'tableHeader',
                      content: [
                        { type: 'paragraph', content: [{ type: 'text', text: 'Budynek' }] },
                      ],
                    },
                  ],
                },
                {
                  type: 'tableRow',
                  content: [
                    {
                      type: 'tableCell',
                      content: [
                        { type: 'paragraph', content: [{ type: 'text', text: 'Jednorodzinny' }] },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              type: 'image',
              attrs: {
                assetId: '28000000-0000-7000-8000-000000000001',
                alt: 'Przekrój schodów',
                caption: null,
              },
            },
          ],
        },
      },
      assets: [
        { id: '28000000-0000-7000-8000-000000000001', url: 'https://files.example/stairs.png' },
      ],
    },
  },
])

const contentPage = async (initialEntry: string) => {
  const rootRoute = createRootRoute({ component: Outlet })
  const app = createRoute({ getParentRoute: () => rootRoute, id: '(app)' })
  const authenticated = createRoute({ getParentRoute: () => app, id: '_authenticated' })

  const onboarded = createRoute({
    getParentRoute: () => authenticated,
    id: '_onboarded',
    beforeLoad: () => ({ selectedPath: { id: pathId }, session: { user: { id: userId } } }),
  })

  const document = createRoute({
    getParentRoute: () => onboarded,
    path: 'zrodla/$code',
    validateSearch: Schema.toStandardSchemaV1(ReferenceDocumentSearch),
    component: () => <DocumentContent sections={sections} />,
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      app.addChildren([authenticated.addChildren([onboarded.addChildren([document])])]),
    ]),
    history: createMemoryHistory({ initialEntries: [initialEntry] }),
  })

  await router.load()

  return {
    router,
    page: (
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    ),
  }
}

const renderContent = async (initialEntry = '/zrodla/prawo-budowlane') => {
  const { router, page } = await contentPage(initialEntry)

  await act(async () => root.render(page))

  return router
}

const hydrateFromServer = async (page: React.ReactNode) => {
  const host = container.appendChild(document.createElement('div'))
  host.innerHTML = renderToString(page)
  const serverHtml = host.innerHTML
  const onRecoverableError = vi.fn()
  const consoleError = vi.spyOn(console, 'error')
  const hydrated = await act(async () => hydrateRoot(host, page, { onRecoverableError }))

  expect(onRecoverableError).not.toHaveBeenCalled()
  expect(consoleError).not.toHaveBeenCalled()
  consoleError.mockRestore()
  onTestFinished(async () => act(async () => hydrated.unmount()))

  const server = document.createElement('div')
  server.innerHTML = serverHtml

  return { host, server }
}

const unit = (address: string) => container.ownerDocument.getElementById(`jednostka-${address}`)

const highlighted = () =>
  [...container.querySelectorAll('[data-highlighted="true"]')].map(element => element.id)

const openOutline = async () => {
  await act(async () =>
    container.querySelector<HTMLButtonElement>('button[aria-label="Spis treści"]')?.click(),
  )

  return vi.waitFor(() => {
    const outline = document.body.querySelector('nav[aria-label="Spis treści"]')

    expect(outline).not.toBeNull()

    return outline!
  })
}

test('the table of contents opens as a tree of chapters and their articles', async () => {
  await renderContent()

  expect(document.body.querySelector('nav[aria-label="Spis treści"]')).toBeNull()

  const outline = await openOutline()
  const chapter = outline.querySelector(':scope > ul > li')

  expect(chapter?.querySelector(':scope > a')?.textContent).toBe(
    'Rozdział 2 Uczestnicy procesu budowlanego',
  )
  expect(chapter?.querySelector(':scope > ul > li > a')?.getAttribute('href')).toBe(
    '/zrodla/prawo-budowlane?jednostka=art%3A17',
  )
  expect([...outline.querySelectorAll('a')].map(link => link.textContent)).toEqual([
    'Rozdział 2 Uczestnicy procesu budowlanego',
    'Art. 17.',
    'Art. 18.',
    'Art. 29a.',
    '§ 68.',
  ])
})

test('choosing a unit in the table of contents closes it and moves to the unit', async () => {
  const router = await renderContent()
  const outline = await openOutline()

  await act(async () =>
    [...outline.querySelectorAll<HTMLAnchorElement>('a')]
      .find(link => link.textContent === 'Art. 18.')
      ?.click(),
  )

  await vi.waitFor(() =>
    expect(document.body.querySelector('nav[aria-label="Spis treści"]')).toBeNull(),
  )
  expect(router.state.location.search).toEqual({ jednostka: 'art:18' })
  expect(highlighted()).toEqual(['jednostka-art:18'])
  expect(scrolledTo).toEqual(['jednostka-art:18'])
})

test('the reader shows the full text with an anchor per unit', async () => {
  await renderContent()

  expect(unit('art:17/pkt:2')?.querySelector('[data-status]')?.textContent).toBe(
    'inspektor nadzoru inwestorskiego;',
  )
  expect(unit('art:17')?.contains(unit('art:17/pkt:1'))).toBe(true)
  expect(unit('par:68')?.querySelector('th')?.textContent).toBe('Budynek')
  expect(unit('par:68')?.querySelector('td')?.textContent).toBe('Jednorodzinny')
  expect(unit('par:68')?.querySelector('img')?.getAttribute('src')).toBe(
    'https://files.example/stairs.png',
  )
  expect(highlighted()).toEqual([])
})

test('units print the markers of the source, with unnumbered text after the points it closes', async () => {
  await renderContent()

  expect(unit('art:18/ust:1')?.textContent).toBe(
    '1.Do obowiązków inwestora należy zapewnienie:1)opracowania projektu,– przez osoby o odpowiednich kwalifikacjach zawodowych.',
  )
  expect(unit('art:18/ust:1/txt:1')).toBeNull()

  const closing = unit('art:18/ust:1/pkt:1')?.parentElement?.lastElementChild

  expect(closing?.textContent).toBe('– przez osoby o odpowiednich kwalifikacjach zawodowych.')
  expect(closing?.querySelector('span')).toBeNull()
})

test('a repealed unit keeps its marker and reads muted', async () => {
  await renderContent()

  expect(unit('art:18/ust:2')?.textContent).toBe('2.(uchylony)')
  expect(unit('art:18/ust:2')?.querySelector('[data-status="repealed"]')).not.toBeNull()
  expect(unit('art:18/ust:1')?.querySelector('[data-status="repealed"]')).toBeNull()
})

test('a letter index in a marker is raised', async () => {
  await renderContent()

  const heading = unit('art:29a')?.querySelector('h3')

  expect(heading?.textContent).toBe('Art. 29a.')
  expect(heading?.querySelector('sup')?.textContent).toBe('a')
})

test('a fragment link scrolls to its unit and highlights it', async () => {
  await renderContent('/zrodla/prawo-budowlane?jednostka=art%3A17%2Fpkt%3A2')

  expect(highlighted()).toEqual(['jednostka-art:17/pkt:2'])
  expect(scrolledTo).toEqual(['jednostka-art:17/pkt:2'])
})

test('a fragment link to a unit missing from this edition says so', async () => {
  await renderContent('/zrodla/prawo-budowlane?jednostka=art%3A57')

  expect(container.textContent).toContain('W tym wydaniu nie ma jednostki art. 57.')
  expect(highlighted()).toEqual([])
  expect(scrolledTo).toEqual([])
})

test('a unit linked to questions on the path offers them with their count', async () => {
  await renderContent()

  const buttons = [...container.querySelectorAll('article button')].map(button => [
    button.closest('[id^="jednostka-"]')?.id,
    button.getAttribute('aria-label'),
    button.textContent,
  ])

  expect(buttons).toEqual([
    ['jednostka-art:17/pkt:2', 'Pytania na Twojej ścieżce (3): art. 17 pkt 2', '3'],
  ])
})

const linkedButtons = (rendered: Element) =>
  [...rendered.querySelectorAll('article button')].map(button => button.getAttribute('aria-label'))

test('the server render of the linked questions hydrates from the cached counts', async () => {
  const { page } = await contentPage('/zrodla/prawo-budowlane')

  const { host, server } = await hydrateFromServer(page)

  for (const rendered of [server, host]) {
    expect(linkedButtons(rendered)).toEqual(['Pytania na Twojej ścieżce (3): art. 17 pkt 2'])
  }
})

test('question counts that cannot be read leave the document text in place', async () => {
  vi.stubGlobal('fetch', async () => new Response(null, { status: 500 }))
  queryClient.removeQueries()

  await renderContent()

  await vi.waitFor(() =>
    expect(
      queryClient
        .getQueryCache()
        .getAll()
        .map(query => query.state.status),
    ).toEqual(['error']),
  )
  expect(unit('art:17/pkt:2')?.textContent).toBe('2)inspektor nadzoru inwestorskiego;')
  expect(linkedButtons(container)).toEqual([])
  expect(container.querySelector('[role="alert"]')).toBeNull()
})

test('the questions of a unit open grouped into written and oral, each linking to its details page', async () => {
  const request = {
    params: { qualificationPathId: pathId, code },
    query: { address: DocumentSectionAddress.make('art:17/pkt:2') },
  }

  queryClient.setQueryData(
    linkedWrittenQuestionsInfiniteQueryOptions(apiHttpClient, userId, request).queryKey,
    {
      pages: [
        Schema.decodeSync(LinkedWrittenQuestionsResponse)({
          data: [
            {
              questionId: '30000000-0000-7000-8000-000000000001',
              body: 'Kto ustanawia inspektora nadzoru inwestorskiego?',
            },
          ],
          meta: { hasMore: false },
        }),
      ],
      pageParams: [undefined],
    },
  )
  queryClient.setQueryData(
    linkedOralQuestionsInfiniteQueryOptions(apiHttpClient, userId, request).queryKey,
    {
      pages: [
        Schema.decodeSync(LinkedOralQuestionsResponse)({
          data: [
            {
              questionId: '30000000-0000-7000-8000-000000000002',
              body: text('Omów obowiązki inspektora nadzoru.'),
            },
          ],
          meta: { hasMore: false },
        }),
      ],
      pageParams: [undefined],
    },
  )

  await renderContent()

  await act(async () => container.querySelector<HTMLButtonElement>('article button')?.click())

  const sheet = await vi.waitFor(() => {
    const dialog = document.body.querySelector('[role="dialog"]')

    expect(dialog).not.toBeNull()

    return dialog!
  })

  const groups = [...sheet.querySelectorAll('section[aria-labelledby]')].map(group => [
    group.querySelector('h3')?.textContent,
    [...group.querySelectorAll('a')].map(link => [link.textContent, link.getAttribute('href')]),
  ])

  expect(groups).toEqual([
    [
      'Pytania pisemne (2)',
      [
        [
          'Kto ustanawia inspektora nadzoru inwestorskiego?',
          '/pisemny/pytanie/30000000-0000-7000-8000-000000000001',
        ],
      ],
    ],
    [
      'Pytania ustne (1)',
      [
        [
          'Omów obowiązki inspektora nadzoru.',
          '/ustny/pytanie/30000000-0000-7000-8000-000000000002',
        ],
      ],
    ],
  ])
})
