// @vitest-environment jsdom
import { ContentPath } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import React, { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { PathTree } from './PathTree'

const path = (
  number: number,
  kind: typeof ContentPath.Encoded.kind,
  scope: typeof ContentPath.Encoded.scope,
) =>
  Schema.decodeSync(ContentPath)({
    id: `10000000-0000-7000-8000-00000000000${number}`,
    name: `Ścieżka ${number}`,
    specialization: {
      code: 'inzynieryjna-drogowa',
      name: 'Inżynieryjna drogowa',
      description: null,
    },
    kind,
    scope,
  })

const construction = { code: 'kierowanie', name: 'Kierowania robotami' } as const
const design = { code: 'projektowanie', name: 'Projektowanie' } as const
const unrestricted = { code: 'bez-ograniczen', name: 'Bez ograniczeń' } as const
const restricted = { code: 'w-ograniczonym-zakresie', name: 'W ograniczonym zakresie' } as const

const paths = [
  path(1, design, unrestricted),
  path(2, construction, restricted),
  path(3, construction, unrestricted),
]

const [designPath, restrictedPath, unrestrictedPath] = paths.map(({ id }) => id)

const changed = vi.fn()

const Selection = ({ initial }: { initial: ReadonlyArray<QualificationPathId> }) => {
  const [value, setValue] = useState(initial)

  const change = (next: Array<QualificationPathId>) => {
    changed(next)
    setValue(next)
  }

  return (
    <PathTree
      paths={paths}
      value={value}
      onValueChange={change}
      disabled={false}
    />
  )
}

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
  document.body.replaceChildren()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

const render = (initial: ReadonlyArray<QualificationPathId>) =>
  act(async () => root.render(<Selection initial={initial} />))

const items = () => [...container.querySelectorAll<HTMLElement>('[role="treeitem"]')]

const labelOf = (element: HTMLElement) =>
  element.querySelector('[data-slot="tree-label"]')?.textContent

const item = (label: string) => items().find(element => labelOf(element) === label)!

const press = async (label: string, part: 'label' | 'checkbox') => {
  const target = item(label).querySelector<HTMLElement>(`[data-slot="tree-${part}"]`)

  expect(target).toBeTruthy()
  await act(async () => target?.click())
}

const state = (label: string) => item(label).getAttribute('aria-checked')

test('groups paths by specialization, kind and scope', async () => {
  await render([])
  await press('Inżynieryjna drogowa', 'label')
  await press('Kierowania robotami', 'label')

  expect(items().map(labelOf)).toEqual([
    'Wszystkie ścieżki',
    'Inżynieryjna drogowa',
    'Kierowania robotami',
    'Bez ograniczeń',
    'W ograniczonym zakresie',
    'Projektowanie',
  ])
})

test('a group checks every path in it and unchecks them again', async () => {
  await render([])
  await press('Inżynieryjna drogowa', 'label')
  await press('Kierowania robotami', 'checkbox')

  expect(changed).toHaveBeenLastCalledWith([unrestrictedPath, restrictedPath])
  expect(state('Kierowania robotami')).toBe('true')
  expect(state('Inżynieryjna drogowa')).toBe('mixed')
  expect(state('Wszystkie ścieżki')).toBe('mixed')

  await press('Kierowania robotami', 'checkbox')

  expect(changed).toHaveBeenLastCalledWith([])
  expect(state('Wszystkie ścieżki')).toBe('false')
})

test('a single path is toggled once by its row and once by its checkbox', async () => {
  await render([designPath!])
  await press('Inżynieryjna drogowa', 'label')
  await press('Kierowania robotami', 'label')

  await press('Bez ograniczeń', 'label')

  expect(changed).toHaveBeenCalledTimes(1)
  expect(state('Bez ograniczeń')).toBe('true')

  await press('Bez ograniczeń', 'checkbox')

  expect(changed).toHaveBeenCalledTimes(2)
  expect(state('Bez ograniczeń')).toBe('false')
  expect(changed).toHaveBeenLastCalledWith([designPath])
})
