import { expect } from '@effect/vitest'
import { DateTime, Effect } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor, signedOutDevice } from '~backend/testing/TestVisitor.js'

import { AccountDeletionRepository } from '../../application/ports/AccountDeletionRepository.js'
import * as Identity from '../../layers.js'
import { accountStatements } from '../../testing/AccountStatements.js'
import { sendCodeTo } from '../../testing/Devices.js'

const firstRequest = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')
const laterRequest = DateTime.makeUnsafe('2026-11-14T08:00:00.000Z')

const accountWithEveryRecord = Effect.gen(function* () {
  const visitor = yield* signedInVisitor
  const statements = yield* accountStatements
  const device = yield* signedOutDevice

  yield* statements.linkProvider(visitor.userId)
  yield* sendCodeTo(device, visitor.email)

  return visitor
})

integration('SqlAccountDeletionRepository', shared => {
  shared.layer(onTestDatabase(Identity.adapters))(it => {
    it.effect('marks one account and keeps the date of its first request', () =>
      Effect.gen(function* () {
        const accountDeletionRepository = yield* AccountDeletionRepository
        const statements = yield* accountStatements
        const leaving = yield* signedInVisitor
        const staying = yield* signedInVisitor

        yield* accountDeletionRepository.requestDeletion(leaving.userId, firstRequest)
        yield* accountDeletionRepository.requestDeletion(leaving.userId, laterRequest)

        expect(yield* statements.requestDates([leaving.userId, staying.userId])).toEqual(
          [
            { id: leaving.userId, deletionRequestedAt: firstRequest },
            { id: staying.userId, deletionRequestedAt: null },
          ].toSorted((left, right) => left.id.localeCompare(right.id)),
        )
        expect(yield* accountDeletionRepository.lockAccountPendingDeletion(leaving.userId)).toBe(
          true,
        )
        expect(yield* accountDeletionRepository.lockAccountPendingDeletion(staying.userId)).toBe(
          false,
        )
      }),
    )

    it.effect('deletes the account with its sessions, providers and codes, and no other', () =>
      Effect.gen(function* () {
        const accountDeletionRepository = yield* AccountDeletionRepository
        const statements = yield* accountStatements
        const leaving = yield* accountWithEveryRecord
        const staying = yield* accountWithEveryRecord
        const kept = yield* statements.recordsOf(staying)

        expect(kept).toEqual({ users: 1, sessions: 1, providers: 1, codes: 1 })
        expect(yield* statements.recordsOf(leaving)).toEqual(kept)

        yield* accountDeletionRepository.deleteUser(leaving.userId)

        expect(yield* statements.recordsOf(leaving)).toEqual({
          users: 0,
          sessions: 0,
          providers: 0,
          codes: 0,
        })
        expect(yield* statements.recordsOf(staying)).toEqual(kept)
      }),
    )

    it.effect('makes a second cleanup of one account wait', () =>
      Effect.gen(function* () {
        const accountDeletionRepository = yield* AccountDeletionRepository
        const leaving = yield* signedInVisitor

        yield* accountDeletionRepository.requestDeletion(leaving.userId, firstRequest)

        const lock = accountDeletionRepository.lockAccountPendingDeletion(leaving.userId)

        expect(yield* overlap(lock, lock)).toEqual([true, true])
      }),
    )

    it.effect('keeps new rows off an account while it is cleaned up', () =>
      Effect.gen(function* () {
        const accountDeletionRepository = yield* AccountDeletionRepository
        const statements = yield* accountStatements
        const leaving = yield* signedInVisitor

        yield* accountDeletionRepository.requestDeletion(leaving.userId, firstRequest)

        yield* overlap(
          accountDeletionRepository.lockAccountPendingDeletion(leaving.userId),
          statements.linkProvider(leaving.userId),
        )

        expect(yield* statements.recordsOf(leaving)).toMatchObject({ providers: 1 })
      }),
    )
  })
})
