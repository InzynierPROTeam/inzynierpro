import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer } from 'effect'

import type { StaffWriteError } from './errors.js'
import { StaffRepository } from './staff.repository.js'

export class StaffAccountService extends Context.Service<
  StaffAccountService,
  {
    readonly lockManagement: Effect.Effect<void, StaffWriteError>
    readonly forgetAccount: (userId: UserId) => Effect.Effect<void, StaffWriteError>
  }
>()('api/modules/staff/StaffAccountService') {
  static readonly layer = Layer.effect(
    StaffAccountService,
    Effect.gen(function* () {
      const staffRepository = yield* StaffRepository

      return StaffAccountService.of({
        lockManagement: staffRepository.lockStaffManagement.pipe(
          Effect.withSpan('StaffAccountService.lockManagement'),
        ),
        forgetAccount: Effect.fn('StaffAccountService.forgetAccount')(userId =>
          staffRepository.removeAccount(userId),
        ),
      })
    }),
  )
}
