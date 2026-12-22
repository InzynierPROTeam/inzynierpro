import { CurrentSessionResponse } from '@inzpro/api-contracts/modules/identity/responses'
import { QualificationPathsResponse } from '@inzpro/api-contracts/modules/preparation/responses'
import { Email } from '@inzpro/domain/common/email'
import { Effect, Layer, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { Transaction } from '~backend/database/Transaction.js'
import * as LearningContent from '~backend/modules/learning-content/layers.js'
import { catalogueTestTime, fixedWallClockLayer } from '~backend/testing/Clock.js'
import { testDatabaseLayer } from '~backend/testing/DatabaseLayer.js'
import { startTestApi, type TestApi } from '~backend/testing/legacy/ApiServer.js'

import { seedAccounts } from '../../seed/Accounts.js'
import { readSeedArguments } from '../../seed/Arguments.js'

let api: TestApi

const seeding = <A, E>(
  operation: Effect.Effect<A, E, Layer.Success<ReturnType<typeof seedServices>>>,
) => Effect.runPromise(operation.pipe(Effect.provide(seedServices()), Effect.scoped))

const seedServices = () =>
  Layer.mergeAll(
    Transaction.layer,
    LearningContent.storage,
    fixedWallClockLayer(catalogueTestTime),
  ).pipe(Layer.provideMerge(testDatabaseLayer))

const seed = (...args: ReadonlyArray<string>) =>
  seeding(Effect.flatMap(readSeedArguments(args), seedAccounts))

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const uniqueEmail = () =>
  Schema.decodeSync(Email)(`seed-${SecureRandom.uuidV7Unsafe()}@example.com`)

const signedIn = async (email: string) => {
  const visitor = api.visitor()

  await visitor.sendCode(email)
  await visitor.signIn(email, api.lastCodeFor(email))

  return visitor
}

const read = async (email: string) => {
  const visitor = await signedIn(email)
  const session = await visitor.jar.fetch(new URL('/api/v1/identity/session', api.baseUrl))
  const paths = await visitor.jar.fetch(new URL('/api/v1/preparation/paths', api.baseUrl))

  return {
    role: Schema.decodeUnknownSync(CurrentSessionResponse)(await session.json()).role,
    pathCount: Schema.decodeUnknownSync(Schema.toCodecJson(QualificationPathsResponse))(
      await paths.json(),
    ).data.length,
  }
}

describe('seed account arguments', () => {
  test('--admin creates a missing account as an admin without demo data', async () => {
    const email = uniqueEmail()

    await seed('--admin', email)
    await seed('--admin', email)

    expect(await read(email)).toEqual({ role: 'admin', pathCount: 0 })
  })

  test('--demo creates a missing account with demo data and no staff role', async () => {
    const email = uniqueEmail()

    await seed('--demo', email)
    await seed('--demo', email)

    expect(await read(email)).toEqual({ role: 'user', pathCount: 2 })
  })

  test('both arguments accept the same e-mail', async () => {
    const email = uniqueEmail()

    await seed('--', '--admin', email, '--demo', email)
    await seed('--admin', email, '--demo', email)

    expect(await read(email)).toEqual({ role: 'admin', pathCount: 2 })
  })

  test.each([[['--admin', 'not-an-email']], [['--owner', 'anna@example.com']]])(
    'rejects %j',
    async args => {
      await expect(seed(...args)).rejects.toThrow('Usage: seed')
    },
  )
})
