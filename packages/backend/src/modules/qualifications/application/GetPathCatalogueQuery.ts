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
  const pathCatalogueReader = yield* PathCatalogueReader
  const qualificationDirectoryReader = yield* QualificationDirectoryReader

  yield* staffAccess.require(input.actorId, sourcesManagePermission)

  return {
    chambers: yield* qualificationDirectoryReader.chambers,
    ...(yield* pathCatalogueReader.catalogue),
  }
})
