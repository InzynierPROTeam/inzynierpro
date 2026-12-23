import type { UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { AccessActor } from '../domain/AccessChange.js'
import { StaffAccessReader } from './ports/StaffAccessReader.js'
import { StaffRepository } from './ports/StaffRepository.js'
import * as StaffAccessSaving from './StaffAccessSaving.js'

export class StaffSeedAccess extends Context.Service<
  StaffSeedAccess,
  {
    readonly grant: (userId: UserId, access: UserAccess) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/staff/StaffSeedAccess') {
  static readonly layer = Layer.effect(
    StaffSeedAccess,
    Effect.gen(function* () {
      const staffAccessReader = yield* StaffAccessReader
      const staffRepository = yield* StaffRepository

      return StaffSeedAccess.of({
        grant: Effect.fn('StaffSeedAccess.grant')((userId, access) =>
          StaffAccessSaving.save(
            { staffAccessReader, staffRepository },
            { userId, access, actor: AccessActor.Seed() },
          ),
        ),
      })
    }),
  )
}
