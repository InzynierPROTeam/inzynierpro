// @vitest-environment jsdom
import {
  ProcessGuideStage,
  type StageDate,
} from '@inzpro/api-contracts/modules/qualification-process/responses'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { ProcessGuidePosition } from '@inzpro/domain/modules/qualification-process/process-stage'
import { Schema } from 'effect'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { ProcessGuideTimeline } from './ProcessGuideTimeline'

let root: Root
let container: HTMLDivElement

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  vi.unstubAllGlobals()
})

const stage = (index: number, name: string, date: typeof StageDate.Encoded | null) =>
  Schema.decodeSync(ProcessGuideStage)({
    id: `56000000-0000-4000-8000-00000000000${index}`,
    code: `stage-${index}`,
    name,
    phase: 'formalities',
    description: {
      content: {
        version: 1,
        doc: {
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: `${name} opis` }] }],
        },
      },
      assets: [],
    },
    sourceUrl: 'https://example.com/stage',
    checkedAt: '2026-11-26T12:00:00.000Z',
    date,
  })

const source = { url: 'https://example.com/date', checkedAt: '2026-11-26T12:00:00.000Z' }

const stages = [
  stage(1, 'Dokumenty', null),
  stage(2, 'Wniosek', {
    scope: 'district',
    startsAt: '2026-07-12T22:00:00.000Z',
    endsAt: '2026-07-27T22:00:00.000Z',
    isConfirmed: true,
    timing: 'passed',
    source,
  }),
  stage(3, 'Opłata', {
    scope: 'shared',
    startsAt: '2027-01-31T23:00:00.000Z',
    endsAt: null,
    isConfirmed: false,
    timing: 'upcoming',
    source,
  }),
  stage(4, 'Egzamin pisemny', {
    scope: 'exam-session',
    startsAt: '2027-05-20T22:00:00.000Z',
    endsAt: null,
    isConfirmed: true,
    timing: 'upcoming',
    source: null,
  }),
]

const render = (currentPosition: number) =>
  act(async () =>
    root.render(
      <ProcessGuideTimeline
        stages={stages}
        currentPosition={ProcessGuidePosition.make(currentPosition)}
        today={UtcIsoDateTime.make('2026-11-25T23:00:00.000Z')}
      />,
    ),
  )

const items = () => [...container.querySelectorAll('ol > li')]

test('you are here sits before the stage at the current position', async () => {
  await render(2)

  const marker = items().findIndex(item => item.getAttribute('aria-label') === 'Jesteś tutaj')

  expect(marker).toBe(2)
  expect(items()[marker]?.textContent).toContain('26 listopada 2026')
  expect(items()[marker + 1]?.textContent).toContain('Opłata')
})

test('you are here follows the last stage once every dated stage has passed', async () => {
  await render(4)

  expect(items().at(-1)?.getAttribute('aria-label')).toBe('Jesteś tutaj')
})

test('dates are labelled as passed, unconfirmed or unknown with their sources', async () => {
  await render(2)
  const [documents, application, , fee, written] = items()

  expect(documents?.textContent).toContain('Termin jeszcze nieznany')
  expect(application?.textContent).toContain('13 lipca 2026 – 28 lipca 2026')
  expect(application?.textContent).toContain('minął')
  expect(application?.textContent).toContain('Termin Twojej izby okręgowej')
  expect(application?.querySelector('a[href="https://example.com/date"]')?.textContent).toBe(
    'Źródło',
  )
  expect(fee?.textContent).toContain('~ 1 lutego 2027')
  expect(fee?.textContent).toContain('niepotwierdzony')
  expect(fee?.textContent).not.toContain('minął')
  expect(written?.textContent).toContain('Termin sesji egzaminacyjnej')
  expect(written?.textContent).not.toContain('Źródło ·')
  expect(written?.querySelector('a[href="https://example.com/date"]')).toBeNull()
})
