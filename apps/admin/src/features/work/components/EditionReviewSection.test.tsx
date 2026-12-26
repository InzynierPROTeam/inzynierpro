// @vitest-environment jsdom
import type { EditionReview } from '@inzpro/api-contracts/modules/work-items/responses'
import {
  sourcesManagePermission,
  workItemsHandlePermission,
} from '@inzpro/domain/common/permission'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import {
  EliBuildId,
  EliUnitCount,
  EliWarningIndex,
  amendmentUnresolved,
} from '@inzpro/domain/modules/learning-content/eli-build'
import {
  WorkItemId,
  workStatusDismissed,
  workStatusOpen,
} from '@inzpro/domain/modules/work-items/work-item'
import { workKeys } from '@inzpro/queries/modules/work-items/keys'
import { expect, test } from 'vitest'
import { button, staffPage, userId } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { EditionReviewSection } from './EditionReviewSection'

const id = WorkItemId.make('21000000-0000-7000-8000-000000000221')
const buildId = EliBuildId.make('21000000-0000-7000-8000-000000000222')
const page = staffPage('work/$id', `/work/${id}`)
const params = { id }

const review: EditionReview = {
  editionId: DocumentEditionId.make('21000000-0000-7000-8000-000000000223'),
  buildId,
  label: 'Prawo budowlane',
  unitCount: EliUnitCount.make(0),
  changedCount: EliUnitCount.make(0),
  addedCount: EliUnitCount.make(0),
  removedCount: EliUnitCount.make(0),
  amendingActs: [],
  warnings: [],
}

const preloadReview = (data: EditionReview) => {
  page.preload(workKeys.getEditionReview(userId, { params }), data)
  page.preload(workKeys.listEditionReviewChanges(userId, { params, query: {} }), {
    data: [],
    meta: { total: 0, page: 1, limit: 20, offset: 0 },
  })
}

test('a review without changed units offers publication to a source manager', async () => {
  preloadReview(review)
  await page.render(() => <EditionReviewSection status={workStatusOpen} />, sourcesManagePermission)
  expect(document.body.textContent).toContain(m['work.editionNoChanges']())
  expect(button(m['sources.publish']())?.disabled).toBe(false)
})

test('an unresolved warning links to the tree and disables publication', async () => {
  preloadReview({
    ...review,
    warnings: [
      { kind: amendmentUnresolved, buildId, index: EliWarningIndex.make(0), address: null },
    ],
  })
  await page.render(() => <EditionReviewSection status={workStatusOpen} />, sourcesManagePermission)
  expect(document.querySelector('a[href$="#edition-tree-editor"]')).not.toBeNull()
  expect(button(m['sources.publish']())?.disabled).toBe(true)
})

test('a reviewer without source management cannot publish', async () => {
  preloadReview(review)
  await page.render(
    () => <EditionReviewSection status={workStatusOpen} />,
    workItemsHandlePermission,
  )
  expect(button(m['sources.publish']())).toBeUndefined()
})

test('the review of a discarded draft says so without asking for it', async () => {
  await page.render(
    () => <EditionReviewSection status={workStatusDismissed} />,
    sourcesManagePermission,
  )
  expect(document.body.textContent).toContain(m['work.editionDiscarded']())
  expect(page.api).not.toHaveBeenCalled()
})
