// @vitest-environment jsdom
import { act, createElement } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { RenderTimeProvider, useCurrentTime } from './current-time.js'

const serverTime = '2026-11-13T22:59:59.500Z'
const browserTime = '2026-11-13T23:00:01.000Z'

const CurrentTime = () => useCurrentTime()

const page = createElement(RenderTimeProvider, { value: serverTime }, createElement(CurrentTime))

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

test('hydrates with the time of the server render and then shows the browser time', async () => {
  const container = document.createElement('div')
  const onRecoverableError = vi.fn()

  vi.setSystemTime(serverTime)
  container.innerHTML = renderToString(page)
  expect(container.textContent).toBe(serverTime)

  vi.setSystemTime(browserTime)
  const root = await act(async () => hydrateRoot(container, page, { onRecoverableError }))

  expect(onRecoverableError).not.toHaveBeenCalled()
  expect(container.textContent).toBe('2026-11-13T23:00:00.000Z')

  await act(async () => root.unmount())
})
