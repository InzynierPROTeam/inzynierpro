import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { SyllabusReader } from '../ports/SyllabusReader.js'

export const execute = Effect.fn('Sources.GetSyllabusOptionsQuery.execute')(function* (
  actorId: UserId,
) {
  const staffAccess = yield* StaffAccess

  yield* staffAccess.require(actorId, sourcesManagePermission)

  return yield* Effect.all(
    {
      series: SyllabusReader.use(reader => reader.series),
      chambers: QualificationDirectory.use(directory => directory.chambers),
      sessions: QualificationDirectory.use(directory => directory.sessions),
      paths: QualificationDirectory.use(directory => directory.paths),
    },
    { concurrency: 'unbounded' },
  )
})
