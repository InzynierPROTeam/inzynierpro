import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { Effect, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { EliBuildNotFound } from '../../domain/EliErrors.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import * as EliBuildProgressReading from './EliBuildProgressReading.js'

type Input = {
  readonly actorId: UserId
  readonly buildId: EliBuildId
}

export const execute = Effect.fn('Sources.GetEliBuildQuery.execute')(function* (input: Input) {
  const staffAccess = yield* StaffAccess

  yield* staffAccess.require(input.actorId, sourcesManagePermission)

  const eliBuildReader = yield* EliBuildReader
  const build = yield* eliBuildReader.find(input.buildId)

  if (Option.isNone(build)) {
    return yield* new EliBuildNotFound()
  }

  return yield* EliBuildProgressReading.read(build.value)
})
