import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer, Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { UserQualificationPath } from '../domain/LearnerPath.js'
import * as PathAccessPolicy from '../domain/PathAccessPolicy.js'
import type { PathAccess } from '../domain/PathAccessPolicy.js'
import { PathPermissionDenied } from '../domain/PreparationErrors.js'
import { PathReader } from './ports/PathReader.js'

export class PreparationAccess extends Context.Service<
  PreparationAccess,
  {
    readonly require: (
      userId: UserId,
      pathId: QualificationPathId,
      access?: PathAccess,
    ) => Effect.Effect<UserQualificationPath, InfrastructureError | PathPermissionDenied>
  }
>()('backend/preparation/PreparationAccess') {
  static readonly layer = Layer.effect(
    PreparationAccess,
    Effect.gen(function* () {
      const pathReader = yield* PathReader

      return PreparationAccess.of({
        require: Effect.fn('Preparation.PreparationAccess.require')(
          function* (userId, pathId, access) {
            const path = yield* pathReader.find(userId, pathId)

            if (Option.isNone(path) || !PathAccessPolicy.allowsPathAccess(path.value, access)) {
              return yield* new PathPermissionDenied()
            }

            return path.value
          },
        ),
      })
    }),
  )
}
