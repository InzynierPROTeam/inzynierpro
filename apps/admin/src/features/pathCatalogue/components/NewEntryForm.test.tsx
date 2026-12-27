// @vitest-environment jsdom
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { act } from 'react'
import { expect, test, vi } from 'vitest'
import { press, staffPage } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { NewEntryForm } from './NewEntryForm'

const page = staffPage('path-catalogue', '/path-catalogue')

const create = vi.fn(async () => ({ id: '70000000-0000-7000-8000-000000000001' }))

const onCreated = async () => {}

const Form = () => (
  <NewEntryForm
    codes={['laczne']}
    create={create}
    onCreated={onCreated}
  />
)

const write = (input: HTMLInputElement, value: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })

test('a new entry takes the chosen code and the trimmed name', async () => {
  await page.render(Form, sourcesManagePermission)
  await write(document.querySelector<HTMLInputElement>('input[aria-required="true"]')!, ' Łączne ')
  await press(m['pathCatalogue.save']())

  await vi.waitFor(() =>
    expect(create.mock.calls[0]).toContainEqual({ code: 'laczne', name: 'Łączne' }),
  )
})
