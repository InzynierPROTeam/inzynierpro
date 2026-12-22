import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { Effect, Option } from 'effect'
import { requirePermission } from '~api/modules/staff/application/staff-access.policy.js'

import { UnknownEliBuild } from '../domain/errors.js'
import { EliBuildProgressService } from './eli-build-progress.service.js'
import { EliBuildReader } from './eli-build.reader.js'

export const getEliBuild = Effect.fn('LearningContent.getEliBuild')(function* (
  userId: UserId,
  id: EliBuildId,
) {
  yield* requirePermission(userId, sourcesManagePermission)
  const build = yield* (yield* EliBuildReader).find(id)

  if (Option.isNone(build)) {
    return yield* new UnknownEliBuild()
  }

  return yield* (yield* EliBuildProgressService).read(build.value)
})
