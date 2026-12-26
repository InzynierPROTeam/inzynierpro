// @vitest-environment jsdom
import { PathCatalogue } from '@inzpro/api-contracts/modules/path-catalogue/responses'
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { Schema } from 'effect'
import { expect, test } from 'vitest'
import { dialog, press, staffPage } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { PathPublication } from './PathPublication'

const page = staffPage('path-catalogue', '/path-catalogue')

const [path] = Schema.decodeSync(PathCatalogue.fields.paths)([
  {
    id: '10000000-0000-7000-8000-000000000001',
    name: 'Road design',
    specializationId: '60000000-0000-7000-8000-000000000001',
    qualificationKindId: '70000000-0000-7000-8000-000000000001',
    qualificationScopeId: '80000000-0000-7000-8000-000000000001',
    published: true,
    assignmentCount: 3,
  },
])

const Publication = () => <PathPublication path={path!} />

test('unpublishing tells how many assignments keep working before it is sent', async () => {
  await page.render(Publication, sourcesManagePermission)
  await press(m['pathCatalogue.unpublish']())

  expect(dialog().textContent).toContain(m['pathCatalogue.unpublishHint']({ count: 3 }))

  await press(m['pathCatalogue.unpublish'](), dialog())

  expect(await page.sentPayload()).toEqual({ published: false })
})
