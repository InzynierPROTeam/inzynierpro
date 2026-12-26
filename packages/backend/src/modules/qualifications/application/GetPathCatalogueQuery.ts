import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { PathCatalogueReader } from './ports/PathCatalogueReader.js'
import { QualificationDirectoryReader } from './ports/QualificationDirectoryReader.js'

export const execute = Effect.fn('Qualifications.GetPathCatalogueQuery.execute')(function* (input: {
  readonly actorId: UserId
}) {
  const staffAccess = yield* StaffAccess

  yield* staffAccess.require(input.actorId, sourcesManagePermission)

  const [chambers, catalogue] = yield* Effect.all(
    [
      QualificationDirectoryReader.use(reader => reader.chambers),
      PathCatalogueReader.use(reader => reader.catalogue),
    ],
    { concurrency: 'unbounded' },
  )

  return { chambers, ...catalogue }
})
