// @vitest-environment jsdom
import { chambersManagePermission } from '@inzpro/domain/common/permission'
import { expect, test, vi } from 'vitest'
import { press, staffPage } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { ExamSessionForm } from './ExamSessionForm'

const page = staffPage('exam-sessions', '/exam-sessions')

const entry = {
  generalChamberId: '50000000-0000-7000-8000-000000000001',
  name: 'Sesja Wiosenna',
  writtenAt: '2030-05-24T08:00:00.000Z',
  isConfirmed: false,
  oralPlanningAt: '2030-06-10T07:00:00.000Z',
  selectionClosesAt: '2030-06-30T21:00:00.000Z',
  published: true,
  sourceUrl: 'https://example.org',
}

const save = vi.fn(() => Promise.resolve())

const submit = async (values: typeof entry) => {
  await page.render(
    () => (
      <ExamSessionForm
        entry={values}
        pending={false}
        save={save}
      />
    ),
    chambersManagePermission,
  )
  await press(m['chambers.save']())
}

test('saves a session that closes selection after its exams', async () => {
  await submit(entry)

  expect(save).toHaveBeenCalledWith(entry)
})

test('saves nothing when selection closes before the exams', async () => {
  await submit({ ...entry, selectionClosesAt: '2030-05-01T21:00:00.000Z' })

  expect(save).not.toHaveBeenCalled()
  expect(document.body.textContent).toContain(m['examSessions.closesTooEarly']())
})

test('saves nothing until the name and the written date are given', async () => {
  await submit({ ...entry, name: ' ', writtenAt: '' })

  expect(save).not.toHaveBeenCalled()
  expect(document.body.textContent).toContain(m['examSessions.required']())
  expect(document.body.textContent).toContain(m['examSessions.dateInvalid']())
})
