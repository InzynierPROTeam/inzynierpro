// @vitest-environment jsdom
import React from 'react'
import { expect, test } from 'vitest'

import { staffPage } from '../test/RouteHarness'
import { SearchSnippet } from './SearchSnippet'

const page = staffPage('content', '/content')

test('highlights search terms without rendering markup from the source', async () => {
  await page.render(() => (
    <SearchSnippet match={{ snippet: '<img src=x> <b>budynku</b>', approximate: true }} />
  ))
  expect(document.querySelector('mark')?.textContent).toBe('budynku')
  expect(document.body.textContent).toContain('<img src=x>')
  expect(document.body.textContent).toContain('Dopasowanie przybliżone')
})
