import { Context, DateTime, Effect, Layer } from 'effect'

import { activityRecord } from '../domain/staff-access.rules.js'
import type { StaffActivity } from '../domain/staff.model.js'
import type { StaffWriteError } from './errors.js'
import { StaffRepository } from './staff.repository.js'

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
