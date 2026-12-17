// @vitest-environment jsdom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, test, vi } from 'vitest'
import { ActionDialog } from '~admin/components/ActionDialog'

test('closing a private preview removes its content and reopening starts fresh', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)

  try {
    await act(async () =>
      root.render(
        <ActionDialog
          title="View"
          description="Original"
        >
          {close => (
            <>
              <input aria-label="Draft" />
              <button
                type="button"
                onClick={close}
              >
                Private text
              </button>
            </>
          )}
        </ActionDialog>,
      ),
    )
    expect(document.body.textContent).not.toContain('Private text')
    await act(async () => container.querySelector('button')?.click())
    const draft = document.querySelector('input')!
    draft.value = 'private'
    const hide = document.querySelector<HTMLButtonElement>('[role="dialog"] button')
    expect(document.body.textContent).toContain('Private text')
    await act(async () => hide?.click())
    expect(document.body.textContent).not.toContain('Private text')
    await act(async () => container.querySelector('button')?.click())
    expect(document.querySelector('input')?.value).toBe('')
  } finally {
    await act(async () => root.unmount())
    container.remove()
    vi.unstubAllGlobals()
  }
})
