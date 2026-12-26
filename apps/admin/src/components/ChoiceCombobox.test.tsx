// @vitest-environment jsdom
import { ComboboxItem } from '@inzpro/ui/components/combobox'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import React, { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import {
  ChoiceCombobox,
  ChoiceComboboxContent,
  ChoiceComboboxResults,
  ChoiceComboboxTrigger,
  type ChoiceRequest,
} from './ChoiceCombobox'

const requested = vi.fn()
const names = ['Ada', 'Bruno', 'Celina']

const people = ({ search, page }: ChoiceRequest) => ({
  queryKey: ['people', search ?? null, page],
  queryFn: () => {
    requested({ search, page })
    const found = names.filter(name => !search || name.startsWith(search))

    return {
      data: found.slice((page - 1) * 2, page * 2).map(name => ({ value: name, label: name })),
      meta: { page, limit: 2, offset: (page - 1) * 2, total: found.length },
    }
  },
})

const Picker = () => {
  const [value, setValue] = useState('')

  return (
    <ChoiceCombobox
      value={value}
      onValueChange={setValue}
    >
      <ChoiceComboboxTrigger aria-label="Person">{value || 'Everyone'}</ChoiceComboboxTrigger>
      <ChoiceComboboxContent searchLabel="Search people">
        <ChoiceComboboxResults options={people}>
          <ComboboxItem value="">Everyone</ComboboxItem>
        </ChoiceComboboxResults>
      </ChoiceComboboxContent>
    </ChoiceCombobox>
  )
}

let container: HTMLDivElement
let root: Root

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.useFakeTimers()
  Element.prototype.scrollTo = () => {}

  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)

  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <Picker />
      </QueryClientProvider>,
    ),
  )
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  requested.mockClear()
})

const settle = (milliseconds = 0) => act(async () => vi.advanceTimersByTimeAsync(milliseconds))
const trigger = () => document.querySelector<HTMLButtonElement>('[aria-label="Person"]')!
const searchInput = () => document.querySelector<HTMLInputElement>('[aria-label="Search people"]')!

const options = () =>
  [...document.querySelectorAll('[role="option"]')].map(option => option.textContent)

const click = async (element: Element) => {
  await act(async () => element.dispatchEvent(new MouseEvent('click', { bubbles: true })))
  await settle()
}

const type = async (value: string) => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(
      searchInput(),
      value,
    )
    searchInput().dispatchEvent(new InputEvent('input', { bubbles: true }))
  })
  await settle()
}

const button = (name: string) =>
  [...document.querySelectorAll('button')].find(element => element.textContent === name)!

const option = (name: string) =>
  [...document.querySelectorAll('[role="option"]')].find(element => element.textContent === name)!

test('loads nothing until it is opened, then one page at a time', async () => {
  expect(requested).not.toHaveBeenCalled()

  await click(trigger())
  expect(options()).toEqual(['Everyone', 'Ada', 'Bruno'])
  expect(document.activeElement).toBe(searchInput())

  await click(button('Następna strona'))
  expect(options()).toEqual(['Everyone', 'Celina'])
})

test('searches on the server after a pause and keeps the chosen value', async () => {
  await click(trigger())
  requested.mockClear()

  await type('C')
  await type('Ce')
  expect(requested).not.toHaveBeenCalled()

  await settle(300)
  expect(requested.mock.calls).toEqual([[{ search: 'Ce', page: 1 }]])
  expect(options()).toEqual(['Celina'])

  await click(option('Celina'))
  expect(trigger().textContent).toBe('Celina')
  expect(document.activeElement).toBe(trigger())

  await click(trigger())
  expect(searchInput().value).toBe('')
  await click(option('Everyone'))
  expect(trigger().textContent).toBe('Everyone')
})

test('returns focus to the trigger when it is dismissed from the keyboard', async () => {
  await click(trigger())
  await act(async () => {
    searchInput().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  })
  await settle()

  expect(document.querySelector('[aria-label="Search people"]')).toBeNull()
  expect(document.activeElement).toBe(trigger())
})

test('says when nothing matches', async () => {
  await click(trigger())
  await type('Zz')
  await settle(300)

  expect(options()).toEqual([])
  expect(document.body.textContent).toContain('Brak pasujących wyników.')
})
