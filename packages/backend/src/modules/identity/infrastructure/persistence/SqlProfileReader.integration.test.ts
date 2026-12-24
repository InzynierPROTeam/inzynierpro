import { expect } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { AccountDeletionRepository } from '../../application/ports/AccountDeletionRepository.js'
import { ProfileReader } from '../../application/ports/ProfileReader.js'
import * as Identity from '../../layers.js'

const unknownAccount = UserId.make('0190a000-0000-7000-8000-000000000999')
const requestedAt = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')

integration('SqlProfileReader', shared => {
  shared.layer(onTestDatabase(Identity.adapters))(it => {
    it.effect('finds no profile of a missing account or one waiting for deletion', () =>
      Effect.gen(function* () {
        const profileReader = yield* ProfileReader
        const accountDeletionRepository = yield* AccountDeletionRepository
        const staying = yield* signedInVisitor
        const leaving = yield* signedInVisitor

        yield* accountDeletionRepository.requestDeletion(leaving.userId, requestedAt)

        expect(yield* profileReader.findProfile(leaving.userId)).toEqual(Option.none())
        expect(yield* profileReader.findProfile(unknownAccount)).toEqual(Option.none())
        expect(yield* profileReader.findProfile(staying.userId)).toMatchObject(
          Option.some({ userId: staying.userId, image: Option.none(), privateProfile: false }),
        )
      }),
    )
  })
})
