// @vitest-environment jsdom
import { DailyPlan } from '@inzpro/api-contracts/modules/daily-plan/responses'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { Schema } from 'effect'
import React, { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { DailyPlanDetails, GoalExamPassedPlan } from './DailyPlanDetails'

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

const settings = { version: 1, preference: { mode: 'default' } } as const

const scheduled = {
  settings,
  examDate: '2026-11-19T23:00:00.000Z',
  targetDate: '2026-11-18T23:00:00.000Z',
  daysUntilExam: 7,
  targetQuestionCount: 4,
  completedQuestionCount: 1,
  questionsBehindPace: 0,
}

const renderPlan = async (plan: typeof DailyPlan.Encoded) => {
  const decoded = Schema.decodeSync(DailyPlan)(plan)

  const router = createRouter({
    routeTree: createRootRoute({
      component: () => (
        <DailyPlanDetails
          plan={decoded}
          examPassed={examDate => <GoalExamPassedPlan examDate={examDate} />}
        />
      ),
    }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

  await router.load()
  await act(async () => root.render(<RouterProvider router={router} />))

  return container.textContent ?? ''
}

const detail = (label: string) =>
  [...container.querySelectorAll('li')]
    .find(item => item.querySelector('[data-slot=item-description]')?.textContent === label)
    ?.querySelector('[data-slot=item-title]')?.textContent

test("shows today's progress, the days until the exam and that the learner is on pace", async () => {
  const text = await renderPlan({ status: 'planned', ...scheduled })

  expect(text).toContain('Pytania na dziś: 1 / 4')
  expect(text).toContain('25%')
  expect(detail('Dni do egzaminu')).toBe('7')
  expect(detail('Koniec materiału')).toBe('19 listopada 2026')
  expect(detail('Pytania do nadrobienia')).toBe('Jesteś na bieżąco z planem')
  expect(text).not.toContain('Ponad plan')
})

test('shows surplus above the target and the questions behind a linear pace', async () => {
  const text = await renderPlan({
    status: 'planned',
    ...scheduled,
    completedQuestionCount: 6,
    questionsBehindPace: 3,
  })

  expect(text).toContain('Pytania na dziś: 6 / 4')
  expect(text).toContain('Ponad plan: +2')
  expect(detail('Pytania do nadrobienia')).toBe('3')
})

test('explains the final days before the exam', async () =>
  expect(await renderPlan({ status: 'final_days', ...scheduled })).toContain(
    'Ostatni tydzień przed egzaminem',
  ))

test('wishes luck instead of a target on the exam day', async () => {
  const text = await renderPlan({
    status: 'final_days',
    ...scheduled,
    daysUntilExam: 0,
    targetQuestionCount: 0,
  })

  expect(text).toContain('Dziś egzamin')
  expect(text).not.toContain('Pytania na dziś')
})

test('marks the day done once the round closes', async () => {
  const text = await renderPlan({ status: 'round_completed', ...scheduled, targetQuestionCount: 0 })

  expect(text).toContain('Runda nauki ukończona')
  expect(detail('Odpowiedzi dziś')).toBe('1')
  expect(text).not.toContain('Pytania na dziś')
})

test('asks to update the goal once the exam date has passed', async () => {
  await renderPlan({ status: 'exam_passed', examDate: '2026-11-19T23:00:00.000Z', settings })

  expect(container.textContent).toContain('Termin egzaminu minął')
  expect(container.textContent).toContain('Egzamin był 20 listopada 2026.')
  expect(container.querySelector('a')?.getAttribute('href')).toBe('/profil/sciezki')
})

test('has a distinct message for a path without material', async () =>
  expect(await renderPlan({ status: 'no_material', settings })).toContain(
    'Na tej ścieżce nie ma jeszcze materiału',
  ))
