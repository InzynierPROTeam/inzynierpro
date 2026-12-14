import { DateTime, Effect } from 'effect'

import { activityRecord } from '../domain/staff-access.rules.js'
import type { StaffActivity } from '../domain/staff.model.js'
import { StaffRepository } from './staff.repository.js'

export const recordStaffActivity = Effect.fn('Staff.recordStaffActivity')(function* (
  activity: StaffActivity,
) {
  const staffRepository = yield* StaffRepository

  yield* staffRepository.addActivity(activityRecord(activity, yield* DateTime.now))
})
