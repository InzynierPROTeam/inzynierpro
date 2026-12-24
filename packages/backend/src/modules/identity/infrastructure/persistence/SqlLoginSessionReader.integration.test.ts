import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { LoginSessionReader } from '../../application/ports/LoginSessionReader.js'
import * as Identity from '../../layers.js'
import { accountStatements } from '../../testing/AccountStatements.js'
import { signInAgain } from '../../testing/Devices.js'

const listed = (userId: UserId) =>
  LoginSessionReader.use(reader => reader.sessions(userId, {})).pipe(
    Effect.map(page => page.data.map(session => session.userAgent)),
  )

integration('SqlLoginSessionReader', shared => {
  shared.layer(onTestDatabase(Identity.adapters))(it => {
    it.effect('pages through the live sessions of one account, newest first', () =>
      Effect.gen(function* () {
        const loginSessionReader = yield* LoginSessionReader
        const owner = yield* signedInVisitor

        yield* signedInVisitor
        yield* signInAgain(owner.email, 'Second device')

        const first = yield* loginSessionReader.sessions(owner.userId, {
          limit: PageLimit.make(1),
        })

        const second = yield* loginSessionReader.sessions(owner.userId, {
          limit: PageLimit.make(1),
          cursor: Option.getOrThrow(Option.fromUndefinedOr(first.meta.nextCursor)),
        })

        expect(first.data.map(session => session.userAgent)).toEqual([Option.some('Second device')])
        expect(second.data).toHaveLength(1)
        expect(second.data[0]?.id).not.toBe(first.data[0]?.id)
        expect(second.meta.hasMore).toBe(false)
      }),
    )

    it.effect('leaves out sessions that have expired', () =>
      Effect.gen(function* () {
        const owner = yield* signedInVisitor
        const statements = yield* accountStatements

        yield* statements.expireSessions(owner.userId)
        yield* signInAgain(owner.email, 'Still signed in')

        expect(yield* listed(owner.userId)).toEqual([Option.some('Still signed in')])
      }),
    )
  })
})
