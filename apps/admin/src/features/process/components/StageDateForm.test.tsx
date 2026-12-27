// @vitest-environment jsdom
import type { ManagedStageDate } from '@inzpro/api-contracts/modules/admin-process/responses'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { chambersManagePermission } from '@inzpro/domain/common/permission'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import {
  ProcessStageDateId,
  ProcessStageId,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { expect, test, vi } from 'vitest'
import { press, staffPage } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { StageDateForm } from './StageDateForm'

const page = staffPage('chambers', '/chambers')

const date: ManagedStageDate = {
  id: ProcessStageDateId.make('61000000-0000-7000-8000-000000000001'),
  stageId: ProcessStageId.make('60000000-0000-7000-8000-000000000001'),
  examSessionId: ExamSessionId.make('90000000-0000-7000-8000-000000000001'),
  districtChamberId: null,
  startsAt: UtcIsoDateTime.make('2027-05-01T08:00:00.000Z'),
  endsAt: null,
  isConfirmed: true,
  sourceUrl: 'https://example.org',
  checkedAt: UtcIsoDateTime.make('2027-01-01T00:00:00.000Z'),
}

const save = vi.fn(() => Promise.resolve())

const submit = async (values: ManagedStageDate) => {
  await page.render(
    () => (
      <StageDateForm
        date={values}
        pending={false}
        save={save}
      />
    ),
    chambersManagePermission,
  )
  await press(m['records.save']())
}

test('saves a date with its source', async () => {
  await submit(date)

  expect(save).toHaveBeenCalledWith({
    startsAt: date.startsAt,
    endsAt: null,
    isConfirmed: true,
    sourceUrl: date.sourceUrl,
  })
})

test('saves nothing without a source or with an end before the start', async () => {
  await submit({
    ...date,
    sourceUrl: '',
    endsAt: UtcIsoDateTime.make('2027-04-01T08:00:00.000Z'),
  })

  expect(save).not.toHaveBeenCalled()
  expect(document.body.textContent).toContain(m['records.urlInvalid']())
})
