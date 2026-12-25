// @vitest-environment jsdom
import { AdminRoleRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { teamManagePermission } from '@inzpro/domain/common/permission'
import { Toaster } from '@inzpro/ui/components/toast'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import React, { act } from 'react'
import { expect, test, vi } from 'vitest'
import { press, staffPage } from '~admin/features/content/test/RouteHarness'

import { AddMemberForm } from './AddMemberForm'

const page = staffPage('team/add', '/team/add')

const AddMember = () => (
  <>
    <AddMemberForm onAdded={constVoid} />
    <Toaster closeLabel="Zamknij" />
  </>
)

test('someone who lost the admin role is told why adding an admin was refused', async () => {
  page.api.mockResolvedValue(
    Response.json(Schema.encodeSync(AdminRoleRequired)(new AdminRoleRequired()), { status: 403 }),
  )
  await page.render(AddMember, teamManagePermission)
  const email = document.querySelector<HTMLInputElement>('input[type="email"]')!

  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(
      email,
      'nowa@example.com',
    )
    email.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await press('Dodaj osobę')

  await vi.waitFor(() =>
    expect(document.body.textContent).toContain('Tylko administrator może zmienić'),
  )
})
