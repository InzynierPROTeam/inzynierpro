import type { UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { StaffSeedAccess } from '../application/StaffSeedAccess.js'
import * as Staff from '../layers.js'

export const staffModule = Staff.services.pipe(Layer.provideMerge(Staff.adapters))

export const grantAccess = Effect.fnUntraced(function* (userId: UserId, access: UserAccess) {
  const staffSeedAccess = yield* StaffSeedAccess
  const transaction = yield* Transaction

  yield* transaction.run(staffSeedAccess.grant(userId, access))
})

export const namedVisitor = Effect.fnUntraced(function* (name: string) {
  const visitor = yield* signedInVisitor
  yield* visitor.client.Profiles.RenameProfile({ payload: { name } })

  return visitor
})

export const staffVisitor = Effect.fnUntraced(function* (access: UserAccess, name = 'Anna Nowak') {
  const visitor = yield* namedVisitor(name)

  yield* grantAccess(visitor.userId, access)

  return visitor
})

export const outcomeOf = <A, E extends { readonly _tag: string }, R>(
  request: Effect.Effect<A, E, R>,
) => request.pipe(Effect.match({ onFailure: error => error._tag, onSuccess: () => 'accepted' }))

export type Visitor = Effect.Success<typeof signedInVisitor>
