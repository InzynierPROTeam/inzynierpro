import { expect } from '@effect/vitest'
import { Email } from '@inzpro/domain/common/email'
import { Effect, Layer } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { onOwnServer } from '~backend/testing/OwnServer.js'
import { integration } from '~backend/testing/SharedApi.js'
import { visitorSignedInAs } from '~backend/testing/TestVisitor.js'

import { seedAccounts } from './Accounts.js'
import { readSeedArguments } from './Arguments.js'

const seed = (...args: ReadonlyArray<string>) =>
  Effect.flatMap(readSeedArguments(args), seedAccounts)

const uniqueEmail = SecureRandom.SecureRandom.pipe(
  Effect.flatMap(secureRandom => secureRandom.uuidV7()),
  Effect.map(id => Email.make(`seed-${id}@example.com`)),
)

const read = Effect.fnUntraced(function* (email: Email) {
  const { client } = yield* visitorSignedInAs(email)
  const session = yield* client.Identity.GetCurrentSession()
  const paths = yield* client.Preparation.GetPaths({ query: {} })

  return { role: session?.role, pathCount: paths.data.length }
})

integration('seed accounts', shared => {
  shared.layer(onOwnServer('seed_accounts', Layer.empty))(it => {
    it.effect('--admin creates a missing account as an admin without demo data', () =>
      Effect.gen(function* () {
        const email = yield* uniqueEmail

        yield* seed('--admin', email)
        yield* seed('--admin', email)

        expect(yield* read(email)).toEqual({ role: 'admin', pathCount: 0 })
      }),
    )

    it.effect('--demo creates a missing account with demo data and no staff role', () =>
      Effect.gen(function* () {
        const email = yield* uniqueEmail

        yield* seed('--demo', email)
        yield* seed('--demo', email)

        expect(yield* read(email)).toEqual({ role: 'user', pathCount: 2 })
      }),
    )

    it.effect('both arguments accept the same e-mail', () =>
      Effect.gen(function* () {
        const email = yield* uniqueEmail

        yield* seed('--', '--admin', email, '--demo', email)
        yield* seed('--admin', email, '--demo', email)

        expect(yield* read(email)).toEqual({ role: 'admin', pathCount: 2 })
      }),
    )
  })
})
