// @vitest-environment jsdom
import { contentVerifyPermission } from '@inzpro/domain/common/permission'
import { contentProposalsKeys } from '@inzpro/queries/modules/content-proposals/keys'
import { expect, test } from 'vitest'

import { ImageRequestsPage } from './ImageRequestsPage'
import { staffPage, userId, button } from './test/RouteHarness'

const page = staffPage('image-requests', '/image-requests')

test('shows a proposed image and the independent review actions', async () => {
  page.preload(contentProposalsKeys.images(userId, { params: { status: 'proposed' } }), [
    {
      id: userId,
      status: 'proposed',
      decisionReason: null,
      assetId: null,
      draftId: null,
      proposal: {
        questionId: userId,
        field: 'explanation',
        placement: 'end',
        kind: 'illustration',
        reason: 'dimensions',
        description: 'Wymiary schodów',
        prompt: 'Narysuj schody.',
      },
    },
  ])
  await page.render(ImageRequestsPage, contentVerifyPermission)
  expect(document.body.textContent).toContain('Narysuj schody.')
  expect(button('Potwierdź')).toBeDefined()
  expect(button('Odrzuć')).toBeDefined()
  expect(button('Anuluj')).toBeDefined()
})
