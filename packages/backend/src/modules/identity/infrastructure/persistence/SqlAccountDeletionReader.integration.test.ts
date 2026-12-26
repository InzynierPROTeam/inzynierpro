import { expect } from '@effect/vitest'
import { DateTime, Effect, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { AccountDeletionReader } from '../../application/ports/AccountDeletionReader.js'
import { AccountDeletionRepository } from '../../application/ports/AccountDeletionRepository.js'
import * as Identity from '../../layers.js'

const requestedBefore = DateTime.makeUnsafe('2020-03-01T08:00:00.000Z')
const long = DateTime.makeUnsafe('2020-02-01T08:00:00.000Z')
const recently = DateTime.makeUnsafe('2020-03-01T08:00:00.000Z')

integration('SqlAccountDeletionReader', shared => {
  shared.layer(onTestDatabase(Identity.adapters))(it => {
    it.effect('finds the accounts marked before the moment, one page after another', () =>
      Effect.gen(function* () {
        const accountDeletionReader = yield* AccountDeletionReader
        const accountDeletionRepository = yield* AccountDeletionRepository
        const marked = [yield* signedInVisitor, yield* signedInVisitor]
        const tooRecent = yield* signedInVisitor
        const staying = yield* signedInVisitor

        yield* Effect.forEach(marked, visitor =>
          accountDeletionRepository.requestDeletion(visitor.userId, long),
        )
        yield* accountDeletionRepository.requestDeletion(tooRecent.userId, recently)

        const [first, second] = marked.map(visitor => visitor.userId).toSorted()
        const pending = { requestedBefore, after: Option.none(), limit: 1 }

        expect(yield* accountDeletionReader.findPending(pending)).toEqual([first])

        const next = yield* accountDeletionReader.findPending({
          ...pending,
          after: Option.some(first!),
          limit: 10,
        })

        expect(next).toEqual([second])
        expect(next).not.toContain(staying.userId)
      }),
    )
  })
})
