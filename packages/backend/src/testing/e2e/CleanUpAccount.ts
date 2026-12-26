import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer, Schema } from 'effect'
import { accountSessions, workerRedis } from '~backend/layers.js'
import { env } from '~backend/runtime/config/Environment.js'
import { runFixture } from '~backend/testing/RunFixture.js'
import * as CleanUpAccountCommand from '~backend/workflows/account-deletion/application/CleanUpAccountCommand.js'

const userId = Schema.decodeUnknownSync(UserId)(process.argv[2])

const cleanup = Effect.gen(function* () {
  const config = yield* env

  yield* CleanUpAccountCommand.execute(userId).pipe(
    Effect.provide(accountSessions(config).pipe(Layer.provide(workerRedis(config)))),
  )
})

await runFixture(cleanup)
