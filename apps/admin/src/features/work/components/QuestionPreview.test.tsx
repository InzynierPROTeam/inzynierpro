// @vitest-environment jsdom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, test, vi } from 'vitest'

import { QuestionPreview } from './QuestionPreview'

test('expanding a reported oral question preserves formatting in both the question and its solution', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)

  const paragraph = (text: string) => ({
    content: {
      version: 1,
      doc: {
        type: 'doc',
        content: [
          { type: 'paragraph', content: [{ type: 'text', text, marks: [{ type: 'bold' }] }] },
        ],
      },
    },
    assets: [],
  })

  try {
    await act(async () =>
      root.render(
        <QuestionPreview
          questionText="Summary"
          oralBody={paragraph('Body')}
          answers={[]}
          solution={paragraph('Solution')}
        />,
      ),
    )
    const trigger = container.querySelector('button')!
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    await act(async () => trigger.click())
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(Array.from(container.querySelectorAll('strong'), node => node.textContent)).toEqual([
      'Body',
      'Solution',
    ])
  } finally {
    await act(async () => root.unmount())
    container.remove()
    vi.unstubAllGlobals()
  }
})
