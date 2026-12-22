import { Context, Data, Effect, Layer, Redacted } from 'effect'
import { createClient, type RedisClientType } from 'redis'

export class RedisError extends Data.TaggedError('RedisError')<{
  readonly cause: unknown
}> {
  override get message() {
    return 'Redis operation failed.'
  }
}

export class Redis extends Context.Service<Redis, RedisClientType>()('Redis') {}

const commandTimeoutMillis = 1000

export type RedisConfig = {
  readonly url: Redacted.Redacted
}

export const make = (config: RedisConfig) =>
  Effect.acquireRelease(
    Effect.gen(function* () {
      const runFork = Effect.runForkWith(yield* Effect.context())

      // EXTERNAL: node-redis otherwise holds commands while it reconnects and fails them only after 5 s.
      const client: RedisClientType = createClient({
        url: Redacted.value(config.url),
        disableOfflineQueue: true,
        commandOptions: { timeout: commandTimeoutMillis, rejectInFlight: true },
      })

      // EXTERNAL: node-redis requires an error listener to avoid terminating the process on connection failure.
      client.on('error', (error: Error) => {
        runFork(Effect.logWarning('[Redis]: Connection error.', error.name))
      })

      yield* Effect.tryPromise({
        try: () => client.connect(),
        catch: cause => new RedisError({ cause }),
      })

      return client
    }),
    // EXTERNAL: node-redis close() throws synchronously when its connection has already closed.
    client => Effect.tryPromise(() => client.close()).pipe(Effect.ignore),
  )

export const layer = (config: RedisConfig) =>
  Layer.effect(
    Redis,
    make(config).pipe(Effect.tap(() => Effect.logInfo('[Redis]: Connection established.'))),
  )
