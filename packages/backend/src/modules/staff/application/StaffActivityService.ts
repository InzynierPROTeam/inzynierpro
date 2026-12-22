import { Context, DateTime, Effect, Layer } from 'effect'

import { activityRecord } from '../domain/StaffAccessRules.js'
import type { StaffActivity } from '../domain/StaffModel.js'
import type { StaffWriteError } from './Errors.js'
import { StaffRepository } from './StaffRepository.js'

export class StaffActivityService extends Context.Service<
  StaffActivityService,
  {
    readonly record: (activity: StaffActivity) => Effect.Effect<void, StaffWriteError>
  }
>()('api/modules/staff/StaffActivityService') {
  static readonly layer = Layer.effect(
    StaffActivityService,
    Effect.gen(function* () {
      const staffRepository = yield* StaffRepository

      return StaffActivityService.of({
        record: Effect.fn('StaffActivityService.record')(function* (activity) {
          yield* staffRepository.addActivity(activityRecord(activity, yield* DateTime.now))
        }),
      })
    }),
  )
}
