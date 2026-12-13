// @vitest-environment jsdom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { test, expect, vi } from 'vitest'

import { useDebouncedSearch } from './useDebouncedSearch'

const Search = () => {
  const { query, onQueryChange, waiting } = useDebouncedSearch()

  return (
    <>
      <input
        value={query}
        onChange={event => onQueryChange(event.target.value)}
      />
      <output>{waiting ? 'waiting' : query}</output>
    </>
  )
}

test('typing updates the input immediately and waits for a pause before searching', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.useFakeTimers()
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)

  try {
    await act(async () => root.render(<Search />))
    const input = container.querySelector('input')!
    const output = container.querySelector('output')!

    const type = (value: string) =>
      act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(
          input,
          value,
        )
        input.dispatchEvent(new Event('input', { bubbles: true }))
      })

    await type('a')
    expect(input.value).toBe('a')
    expect(output.textContent).toBe('waiting')
    await act(async () => vi.advanceTimersByTimeAsync(200))
    await type('abc')
    expect(input.value).toBe('abc')
    await act(async () => vi.advanceTimersByTimeAsync(299))
    expect(output.textContent).toBe('waiting')
    await act(async () => vi.advanceTimersByTimeAsync(1))
    expect(output.textContent).toBe('abc')
    await type('')
    expect(output.textContent).toBe('')
  } finally {
    await act(async () => root.unmount())
    container.remove()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  }
})
