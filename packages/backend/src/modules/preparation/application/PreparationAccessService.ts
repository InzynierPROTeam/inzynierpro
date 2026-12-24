import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer } from 'effect'
import type { PathPermissionDenied } from '~backend/modules/preparation/domain/Errors.js'
import type { UserQualificationPath } from '~backend/modules/preparation/domain/PreparationModel.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { checkPathAccess, type PathAccess } from './PathAccessPolicy.js'
import { PreparationReader } from './PreparationReader.js'

export class PreparationAccessService extends Context.Service<
  PreparationAccessService,
  {
    readonly require: (
      userId: UserId,
      pathId: QualificationPathId,
      access?: PathAccess,
    ) => Effect.Effect<UserQualificationPath, InfrastructureError | PathPermissionDenied>
  }
>()('api/modules/preparation/PreparationAccessService') {
  static readonly layer = Layer.effect(
    PreparationAccessService,
    Effect.gen(function* () {
      const preparationReader = yield* PreparationReader

      return PreparationAccessService.of({
        require: Effect.fn('PreparationAccessService.require')((userId, pathId, access) =>
          checkPathAccess(preparationReader, userId, pathId, access),
        ),
      })
    }),
  )
}
