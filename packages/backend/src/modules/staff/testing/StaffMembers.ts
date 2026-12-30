import type { UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as SeedStaffAccessCommand from '../application/SeedStaffAccessCommand.js'
import * as Staff from '../layers.js'

export const staffModule = Staff.services.pipe(Layer.provideMerge(Staff.adapters))

export const grantAccess = (userId: UserId, access: UserAccess) =>
  SeedStaffAccessCommand.execute({ userId, access })

export const namedVisitor = Effect.fnUntraced(function* (name: string) {
  const visitor = yield* signedInVisitor
  yield* visitor.client.ProfileSettings.RenameProfile({ payload: { name } })

  return visitor
})

export const staffVisitor = Effect.fnUntraced(function* (
  access: UserAccess,
  name: string = 'Anna Nowak',
) {
  const visitor = yield* namedVisitor(name)

  yield* grantAccess(visitor.userId, access)

  return visitor
})

export const outcomeOf = <A, E extends { readonly _tag: string }, R>(
  request: Effect.Effect<A, E, R>,
) => request.pipe(Effect.match({ onFailure: error => error._tag, onSuccess: () => 'accepted' }))

export type Visitor = Effect.Success<typeof signedInVisitor>
