import { expect } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { AccountDeletionRepository } from '../../application/ports/AccountDeletionRepository.js'
import { UserLockRepository } from '../../application/ports/UserLockRepository.js'
import * as Identity from '../../layers.js'
import { currentSession, signInAgain } from '../../testing/Devices.js'

const unknownAccount = UserId.make('0190a000-0000-7000-8000-000000000999')
const requestedAt = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')

integration('SqlUserLockRepository', shared => {
  shared.layer(onTestDatabase(Identity.adapters))(it => {
    it.effect('makes commands of one account wait for each other', () =>
      Effect.gen(function* () {
        const userLockRepository = yield* UserLockRepository
        const { userId } = yield* signedInVisitor

        const lock = userLockRepository.lockUser(userId)

        expect(yield* overlap(lock, lock)).toHaveLength(2)
      }),
    )

    it.effect('locks the account it is given and no other', () =>
      Effect.gen(function* () {
        const userLockRepository = yield* UserLockRepository
        const accountDeletionRepository = yield* AccountDeletionRepository

        yield* signedInVisitor

        const { userId } = yield* signedInVisitor

        yield* overlap(
          userLockRepository.lockUser(userId),
          accountDeletionRepository.deleteUser(userId),
        )

        expect(yield* userLockRepository.lockUsersNotPendingDeletion([userId])).toEqual([])
      }),
    )

    it.effect('lets a row that names the locked account be written', () =>
      Effect.gen(function* () {
        const transaction = yield* Transaction
        const userLockRepository = yield* UserLockRepository
        const { userId, email } = yield* signedInVisitor

        const device = yield* transaction.run(
          userLockRepository
            .lockUser(userId)
            .pipe(Effect.andThen(signInAgain(email, 'Second device'))),
        )

        expect(yield* currentSession(device)).toMatchObject({ user: { id: userId } })
      }),
    )

    it.effect('locks only the accounts that exist and are not waiting for deletion', () =>
      Effect.gen(function* () {
        const userLockRepository = yield* UserLockRepository
        const accountDeletionRepository = yield* AccountDeletionRepository
        const staying = yield* signedInVisitor
        const leaving = yield* signedInVisitor

        yield* accountDeletionRepository.requestDeletion(leaving.userId, requestedAt)

        expect(
          yield* userLockRepository.lockUsersNotPendingDeletion([
            staying.userId,
            leaving.userId,
            unknownAccount,
          ]),
        ).toEqual([staying.userId])
      }),
    )

    it.effect('keeps the locked accounts from being deleted until the write is done', () =>
      Effect.gen(function* () {
        const userLockRepository = yield* UserLockRepository
        const accountDeletionRepository = yield* AccountDeletionRepository
        const { userId } = yield* signedInVisitor

        const [locked] = yield* overlap(
          userLockRepository.lockUsersNotPendingDeletion([userId]),
          accountDeletionRepository.deleteUser(userId),
        )

        expect(locked).toEqual([userId])
        expect(yield* userLockRepository.lockUsersNotPendingDeletion([userId])).toEqual([])
      }),
    )
  })
})
