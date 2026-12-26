import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { StaffRepository } from './ports/StaffRepository.js'

export class StaffAccountData extends Context.Service<
  StaffAccountData,
  {
    readonly forgetAccount: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/staff/StaffAccountData') {
  static readonly layer = Layer.effect(
    StaffAccountData,
    Effect.gen(function* () {
      const staffRepository = yield* StaffRepository

      return StaffAccountData.of({
        forgetAccount: Effect.fn('Staff.StaffAccountData.forgetAccount')(userId =>
          staffRepository.forgetAccount(userId),
        ),
      })
    }),
  )
}
