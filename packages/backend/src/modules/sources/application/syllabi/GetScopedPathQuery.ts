import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { SyllabusNotFound } from '../../domain/syllabi/SyllabusErrors.js'
import { PathScopeReader } from '../ports/PathScopeReader.js'

type Input = {
  readonly actorId: UserId
  readonly pathId: QualificationPathId
}

export const execute = Effect.fn('Sources.GetScopedPathQuery.execute')(function* (input: Input) {
  const staffAccess = yield* StaffAccess

  yield* staffAccess.require(input.actorId, sourcesManagePermission)

  const pathScopeReader = yield* PathScopeReader
  const versions = yield* pathScopeReader.versions(input.pathId)

  if (versions.length === 0) {
    return yield* new SyllabusNotFound()
  }

  return { documents: yield* pathScopeReader.documents(input.pathId), versions }
})
