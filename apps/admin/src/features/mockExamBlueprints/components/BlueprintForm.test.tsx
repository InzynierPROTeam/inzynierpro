// @vitest-environment jsdom
import { ManagedExamBlueprints } from '@inzpro/api-contracts/modules/exam-blueprints/responses'
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { Schema } from 'effect'
import { expect, test, vi } from 'vitest'
import { press, staffPage } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { BlueprintForm } from './BlueprintForm'

const page = staffPage('mock-exam-blueprints', '/mock-exam-blueprints')

const act = '20000000-0000-7000-8000-000000000001'

const {
  blueprints: [blueprint],
  documents,
} = Schema.decodeSync(ManagedExamBlueprints)({
  blueprints: [
    {
      id: '30000000-0000-7000-8000-000000000001',
      version: 1,
      durationMinutes: 30,
      passThreshold: 1,
      sections: [
        { position: 1, name: 'Law', questionCount: 2, documents: [{ id: act, title: 'Act' }] },
      ],
      pathIds: [],
    },
  ],
  paths: [],
  documents: [{ id: act, title: 'Act', pathIds: [] }],
})

const publish = vi.fn(() => Promise.resolve())

test('publishes the edited sections', async () => {
  await page.render(
    () => (
      <BlueprintForm
        blueprint={blueprint}
        documents={documents}
        pending={false}
        publish={publish}
      />
    ),
    sourcesManagePermission,
  )
  await press(m['mockExamBlueprints.publish']())

  expect(publish).toHaveBeenCalledWith({
    durationMinutes: 30,
    passThreshold: 1,
    sections: [{ name: 'Law', questionCount: 2, documentIds: [act] }],
  })
})

test('publishes nothing until every number is given', async () => {
  await page.render(
    () => (
      <BlueprintForm
        documents={documents}
        pending={false}
        publish={publish}
      />
    ),
    sourcesManagePermission,
  )
  await press(m['mockExamBlueprints.publish']())

  expect(publish).not.toHaveBeenCalled()
  expect(document.body.textContent).toContain(m['mockExamBlueprints.positiveNumber']())
  expect(document.body.textContent).toContain(m['mockExamBlueprints.nameRequired']())
})
