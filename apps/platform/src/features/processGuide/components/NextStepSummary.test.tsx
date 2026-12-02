// @vitest-environment jsdom
import {
  ChecklistEntry,
  ProcessGuideStage,
  type StageDate,
} from '@inzpro/api-contracts/modules/qualification-process/responses'
import { ProcessGuidePosition } from '@inzpro/domain/modules/qualification-process/process-stage'
import { Schema } from 'effect'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { NextStepSummary } from './NextStepSummary'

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
        doc: { type: 'doc', content: [{ type: 'paragraph' }] },
      },
      assets: [],
    },
    sourceUrl: 'https://example.com/stage',
    checkedAt: '2026-11-26T12:00:00.000Z',
    date,
  })

const source = { url: 'https://example.com/date', checkedAt: '2026-11-26T12:00:00.000Z' }

const applicationWindow = (timing: 'passed' | 'ongoing' | 'upcoming') => ({
  scope: 'district' as const,
  startsAt: '2026-12-31T23:00:00.000Z',
  endsAt: '2027-01-30T23:00:00.000Z',
  isConfirmed: false,
  timing,
  source,
})

const writtenExam = (timing: 'passed' | 'upcoming') => ({
  scope: 'exam-session' as const,
  startsAt: '2027-05-20T22:00:00.000Z',
  endsAt: null,
  isConfirmed: true,
  timing,
  source: null,
})

const entries = [true, true, false, true, false, false, false].map((isTicked, index) =>
  Schema.decodeSync(ChecklistEntry)({
    id: `58000000-0000-4000-8000-00000000010${index}`,
    text: `Punkt ${index + 1}`,
    stageId: null,
    carriesOver: false,
    tickedAt: isTicked ? '2026-11-26T10:00:00.000Z' : null,
  }),
)

const renderSummary = async (stages: ReadonlyArray<ProcessGuideStage>, currentPosition: number) => {
  await act(async () =>
    root.render(
      <NextStepSummary
        stages={stages}
        currentPosition={ProcessGuidePosition.make(currentPosition)}
        entries={entries}
      />,
    ),
  )

  return container.textContent ?? ''
}

test('before the application window opens, the next step is the application with its date and the checklist progress', async () => {
  const text = await renderSummary(
    [
      stage(1, 'Dokumenty', null),
      stage(2, 'Wniosek', applicationWindow('upcoming')),
      stage(3, 'Egzamin pisemny', writtenExam('upcoming')),
    ],
    1,
  )

  expect(text).toContain('2. Wniosek')
  expect(text).toContain('~ 1 stycznia 2027 – 31 stycznia 2027')
  expect(text).not.toContain('trwa')
  expect(text).toContain('Lista formalności: 3/7')
})

test('while the application window is open, the application stays the next step and is marked as ongoing', async () => {
  const text = await renderSummary(
    [
      stage(1, 'Dokumenty', null),
      stage(2, 'Wniosek', applicationWindow('ongoing')),
      stage(3, 'Egzamin pisemny', writtenExam('upcoming')),
    ],
    1,
  )

  expect(text).toContain('2. Wniosek')
  expect(text).toContain('trwa')
})

test('after the application window closes, the next step moves to the written exam', async () => {
  const text = await renderSummary(
    [
      stage(1, 'Dokumenty', null),
      stage(2, 'Wniosek', applicationWindow('passed')),
      stage(3, 'Egzamin pisemny', writtenExam('upcoming')),
    ],
    2,
  )

  expect(text).toContain('3. Egzamin pisemny')
  expect(text).toContain('21 maja 2027')
  expect(text).not.toContain('Wniosek')
})

test('a next stage without a date says its date is not known yet', async () => {
  const text = await renderSummary(
    [stage(1, 'Egzamin pisemny', writtenExam('passed')), stage(2, 'Decyzja', null)],
    1,
  )

  expect(text).toContain('2. Decyzja')
  expect(text).toContain('Termin jeszcze nieznany')
})

test('once every stage has passed, the tile says so and still shows the checklist progress', async () => {
  const text = await renderSummary([stage(1, 'Egzamin pisemny', writtenExam('passed'))], 1)

  expect(text).toContain('Wszystkie terminy w procesie uzyskania uprawnień już minęły.')
  expect(text).toContain('Lista formalności: 3/7')
})
