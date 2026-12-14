// @vitest-environment jsdom
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { QualificationKindId } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import React, { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { KindStep } from './KindStep'
import { ScopeStep } from './ScopeStep'
import { SessionStep } from './SessionStep'
import { SpecializationStep } from './SpecializationStep'

const specializationId = SpecializationId.make('60000000-0000-7000-8000-000000000001')
const qualificationKindId = QualificationKindId.make('70000000-0000-7000-8000-000000000001')
const stay = async () => {}
const leave = () => {}
let queryClient: QueryClient
let root: Root
let container: HTMLDivElement

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('fetch', () => new Promise<Response>(() => {}))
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

const submitStep = async (step: React.ReactElement) => {
  await act(async () =>
    root.render(<QueryClientProvider client={queryClient}>{step}</QueryClientProvider>),
  )
  await act(async () =>
    container
      .querySelector('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })),
  )
}

test.each([
  [
    'specialization',
    <SpecializationStep
      key="specialization"
      initialValue={undefined}
      onNext={stay}
    />,
    'Wybierz specjalność, aby kontynuować.',
  ],
  [
    'qualification kind',
    <KindStep
      key="kind"
      initialValue={undefined}
      specializationId={specializationId}
      onNext={stay}
      onBack={leave}
    />,
    'Wybierz rodzaj uprawnień, aby kontynuować.',
  ],
  [
    'qualification scope',
    <ScopeStep
      key="scope"
      initialValue={undefined}
      specializationId={specializationId}
      qualificationKindId={qualificationKindId}
      onNext={stay}
      onBack={leave}
    />,
    'Wybierz zakres uprawnień, aby kontynuować.',
  ],
  [
    'exam session',
    <SessionStep
      key="session"
      initialSessionId={undefined}
      specializationId={specializationId}
      accessScope={writtenExamAccess}
      onBack={leave}
      submitButton={() => null}
    />,
    'Wybierz sesję egzaminacyjną, aby rozpocząć naukę.',
  ],
])('the %s step explains what to pick before continuing', async (_, step, message) => {
  await submitStep(step)

  expect(container.textContent).toContain(message)
})

test('a chosen specialization continues', async () => {
  const onNext = vi.fn(async () => {})

  await submitStep(
    <SpecializationStep
      initialValue={specializationId}
      onNext={onNext}
    />,
  )

  expect(onNext).toHaveBeenCalledExactlyOnceWith(specializationId)
})
