// @vitest-environment jsdom
import { ExamBlueprintPathPreview } from '@inzpro/api-contracts/modules/exam-blueprints/responses'
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { ExamBlueprintId } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { expect, test } from 'vitest'
import { button, press, staffPage } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { BlueprintPathAvailability } from './BlueprintPathAvailability'

const page = staffPage('mock-exam-blueprints', '/mock-exam-blueprints')

const blueprintId = ExamBlueprintId.make('30000000-0000-7000-8000-000000000001')
const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000001')

const preview = Schema.decodeSync(ExamBlueprintPathPreview)({
  violation: null,
  sections: [{ position: 1, name: 'Law', questionCount: 2, availableQuestionCount: 5 }],
})

const availability = (violation: ExamBlueprintPathPreview['violation']) => () => (
  <BlueprintPathAvailability
    blueprintId={blueprintId}
    pathId={pathId}
    assigned={false}
    preview={{ ...preview, violation }}
  />
)

test('assigns the blueprint to the previewed path', async () => {
  await page.render(availability(null), sourcesManagePermission)
  await press(m['mockExamBlueprints.assign']())

  const [url, init] = page.api.mock.calls[0]!

  expect(init?.method).toBe('PUT')
  expect(url.pathname).toBe(`/api/v1/admin/mock-exam-blueprints/${blueprintId}/paths/${pathId}`)
})

test('a blueprint that does not fit the path cannot be assigned', async () => {
  await page.render(availability('document-outside-path'), sourcesManagePermission)

  expect(document.body.textContent).toContain(
    m['mockExamBlueprints.violation.documentOutsidePath'](),
  )
  expect(button(m['mockExamBlueprints.assign']())?.disabled).toBe(true)
})
