// @vitest-environment jsdom
import type {
  WorkItem,
  WorkSourceDetails,
} from '@inzpro/api-contracts/modules/work-items/responses'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { appReportSubmission } from '@inzpro/domain/modules/submissions/submission'
import {
  WorkItemId,
  workKindTask,
  WorkSourceCount,
  workStatusOpen,
} from '@inzpro/domain/modules/work-items/work-item'
import { workKeys } from '@inzpro/queries/modules/work-items/keys'
import { expect, test } from 'vitest'
import { staffPage, userId } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { SourcesSection } from './SourcesSection'

const id = WorkItemId.make('21000000-0000-7000-8000-000000000221')
const page = staffPage('work/$id', `/work/${id}`)
const params = { id }

const item: WorkItem = {
  id,
  title: null,
  chamberDataReason: null,
  description: '',
  kind: workKindTask,
  status: workStatusOpen,
  priority: 'normal',
  assigneeId: null,
  assigneeName: null,
  needsReassignment: false,
  submissionCount: WorkSourceCount.make(0),
  createdAt: UtcIsoDateTime.make('2026-11-13T12:00:00.000Z'),
  updatedAt: UtcIsoDateTime.make('2026-11-13T12:00:00.000Z'),
  previousId: null,
  resolvingRevisionId: null,
  mergedInto: null,
}

const detached: WorkSourceDetails = {
  recalls: [],
  id: Uuid.make('21000000-0000-7000-8000-000000000222'),
  type: appReportSubmission,
  path: null,
  attached: false,
  category: 'bug',
  comment: null,
  text: 'Test-only report',
  pageUrl: null,
  clientVersion: null,
  location: null,
  locationId: null,
  revisionId: null,
  examSession: null,
  chamber: null,
  examPart: null,
  examDate: null,
  editorReply: null,
  questionText: null,
  current: null,
  oralBody: null,
  solution: null,
  answers: [],
  questionId: null,
}

test('the heading counts every listed submission, a detached one included', async () => {
  page.preload(workKeys.getWorkItem(userId, { params }), item)
  page.preload(workKeys.listWorkSources(userId, { params, query: {} }), {
    data: [detached],
    meta: { total: 1, page: 1, limit: 20, offset: 0 },
  })

  await page.render(SourcesSection)

  expect(document.querySelector('#work-count')?.textContent).toBe(`${m['work.count']()} (1)`)
  expect(document.body.textContent).toContain(m['work.detachedSource']())
})
