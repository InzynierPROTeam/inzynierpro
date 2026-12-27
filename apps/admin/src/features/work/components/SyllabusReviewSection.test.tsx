// @vitest-environment jsdom
import { SyllabusReview } from '@inzpro/api-contracts/modules/work-items/responses'
import {
  type Permission,
  sourcesManagePermission,
  workItemsHandlePermission,
} from '@inzpro/domain/common/permission'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { workKeys } from '@inzpro/queries/modules/work-items/keys'
import { Schema } from 'effect'
import { expect, test } from 'vitest'
import { button, staffPage, userId } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { SyllabusReviewSection } from './SyllabusReviewSection'

const id = WorkItemId.make('21000000-0000-7000-8000-000000000227')
const page = staffPage('work/$id', `/work/${id}`)
const params = { id }

const standard = {
  id: '21000000-0000-7000-8000-000000000228',
  abbreviation: 'PN-B-01025',
  title: 'Rysunek budowlany',
}

const review = (changes: Partial<typeof SyllabusReview.Encoded> = {}) =>
  Schema.decodeSync(SyllabusReview)({
    editionId: '21000000-0000-7000-8000-000000000229',
    seriesName: 'Wykaz norm',
    number: '1/2027',
    interpretationVersion: 2,
    confirmedAt: null,
    itemCount: 1,
    differences: [{ change: 'changed', title: 'Rysunek budowlany', aspects: ['depth'] }],
    blockers: [],
    advisories: [
      {
        advisory: 'documentWithoutQuestions',
        pathId: '10000000-0000-7000-8000-000000000001',
        document: standard,
        section: null,
        questionIds: [],
      },
    ],
    paths: [
      {
        pathId: '10000000-0000-7000-8000-000000000001',
        chamberName: 'PIIB',
        name: 'Projektowanie',
        documentCount: 1,
        addedDocuments: [standard],
        droppedDocuments: [],
      },
    ],
    ...changes,
  })

const show = async (data: SyllabusReview, permission: Permission = sourcesManagePermission) => {
  page.preload(workKeys.getSyllabusReview(userId, { params }), data)
  await page.render(() => <SyllabusReviewSection />, permission)
}

test('a review shows the differences, the paths and offers confirmation', async () => {
  await show(review())
  expect(document.body.textContent).toContain(
    m['work.syllabusNoQuestions']({ title: standard.abbreviation }),
  )
  expect(document.body.textContent).toContain(
    m['work.syllabusGained']({ titles: standard.abbreviation }),
  )
  expect(button(m['work.syllabusConfirm']())?.disabled).toBe(false)
})

test('a blocked review names the reason and cannot be confirmed', async () => {
  await show(review({ blockers: [{ blocker: 'pendingBuild', title: 'Prawo budowlane' }] }))
  expect(document.body.textContent).toContain(m['work.syllabusBlockerPendingBuild']())
  expect(button(m['work.syllabusConfirm']())?.disabled).toBe(true)
})

test('a confirmed review or a reviewer without source management offers no confirmation', async () => {
  await show(review(), workItemsHandlePermission)
  expect(button(m['work.syllabusConfirm']())).toBeUndefined()
})
