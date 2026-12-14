// @vitest-environment jsdom
import { CatalogueDocumentFragment } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { Schema } from 'effect'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { UnitPickerDocument } from './UnitPickerDocument'

const section = (address: string, parentAddress: string | null) => ({
  address,
  parentAddress,
  title: null,
  marker: null,
  status: 'in_force',
  content: null,
})

const { sections } = Schema.decodeUnknownSync(CatalogueDocumentFragment)({
  edition: { id: '20000000-0000-7000-8000-000000000001', label: 'Dz.U. 2025 poz. 418' },
  sections: [section('art:18', null), section('art:18/ust:1', 'art:18')],
})

let container: HTMLDivElement
let root: Root
const chosen = vi.fn()

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  Element.prototype.scrollIntoView = () => {}

  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  chosen.mockReset()
  vi.unstubAllGlobals()
})

const render = (address: (typeof sections)[number]['address'] | null) =>
  act(() =>
    root.render(
      <UnitPickerDocument
        edition="Dz.U. 2025 poz. 418"
        sections={sections}
        address={address}
        onChoose={chosen}
      />,
    ),
  )

const unit = (address: string) => {
  const element = document.getElementById(`jednostka-${address}`)

  if (!element) {
    throw new Error(`No unit ${address}`)
  }

  return element
}

const highlighted = () =>
  [...container.querySelectorAll('[data-highlighted="true"]')].map(element => element.id)

const confirm = () => [...container.querySelectorAll('button')].at(-1)

test('selects the clicked unit and not the units around it', () => {
  render(null)

  expect(confirm()?.disabled).toBe(true)

  act(() => unit('art:18/ust:1').click())

  expect(highlighted()).toEqual(['jednostka-art:18/ust:1'])

  act(() => confirm()?.click())

  expect(chosen).toHaveBeenCalledWith('art:18/ust:1')
})

test('starts with the cited unit selected', () => {
  render(sections[0]?.address ?? null)

  expect(highlighted()).toEqual(['jednostka-art:18'])
  expect(confirm()?.disabled).toBe(false)
})
