import type { UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import * as SeedStaffAccessCommand from '~backend/modules/staff/application/SeedStaffAccessCommand.js'
import * as Staff from '~backend/modules/staff/layers.js'

import { signedInVisitor } from './TestVisitor.js'

export const staffModule = Staff.services.pipe(Layer.provideMerge(Staff.adapters))

export const setStaffAccess = (userId: UserId, access: UserAccess) =>
  SeedStaffAccessCommand.execute({ userId, access })

export const staffVisitor = Effect.fnUntraced(function* (access: UserAccess) {
  const visitor = yield* signedInVisitor

  yield* setStaffAccess(visitor.userId, access)

  return visitor
})
