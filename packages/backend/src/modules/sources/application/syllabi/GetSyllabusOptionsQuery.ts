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

  const qualificationDirectory = yield* QualificationDirectory
  const syllabusReader = yield* SyllabusReader

  const series = yield* syllabusReader.series
  const chambers = yield* qualificationDirectory.chambers
  const sessions = yield* qualificationDirectory.sessions
  const paths = yield* qualificationDirectory.paths

  return { series, chambers, sessions, paths }
})
