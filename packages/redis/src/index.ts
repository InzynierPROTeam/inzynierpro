import { Context, Data, Duration, Effect, Fiber, Layer, Redacted } from 'effect'
import { createClient, type RedisClientType } from 'redis'

export class RedisError extends Data.TaggedError('RedisError')<{
  readonly cause: unknown
}> {
  override get message() {
    return 'Redis operation failed.'
  }
}

export class Redis extends Context.Service<Redis, RedisClientType>()('Redis') {}

export const CommandTimeout = Context.Reference<Duration.Duration>('RedisCommandTimeout', {
  defaultValue: () => Duration.seconds(1),
})

export type RedisConfig = {
  readonly url: Redacted.Redacted
}

const createDisconnected = Effect.fnUntraced(function* (config: RedisConfig) {
  const runFork = Effect.runForkWith(yield* Effect.context())
  const commandTimeout = yield* CommandTimeout

  // EXTERNAL: node-redis otherwise holds commands while it reconnects and fails them only after 5 s.
  const client: RedisClientType = createClient({
    url: Redacted.value(config.url),
    disableOfflineQueue: true,
    commandOptions: { timeout: Duration.toMillis(commandTimeout), rejectInFlight: true },
  })

  // EXTERNAL: node-redis requires an error listener to avoid terminating the process on connection failure.
  client.on('error', (error: Error) => {
    runFork(Effect.logWarning('[Redis]: Connection error.', error.name))
  })

  return client
})

const connect = (client: RedisClientType) =>
  Effect.tryPromise({
    try: () => client.connect(),
    catch: cause => new RedisError({ cause }),
  })

// EXTERNAL: node-redis close() throws synchronously when its connection has already closed.
const close = (client: RedisClientType) =>
  Effect.tryPromise(() => client.close()).pipe(Effect.ignore)

export const make = (config: RedisConfig) =>
  Effect.acquireRelease(
    Effect.gen(function* () {
      const client = yield* createDisconnected(config)

      // EXTERNAL: node-redis retries a failed first connection forever and only destroy() ends it.
      yield* connect(client).pipe(Effect.onInterrupt(() => Effect.sync(() => client.destroy())))

      return client
    }),
    close,
    { interruptible: true },
  )

export const makeConnectingInBackground = (config: RedisConfig) =>
  Effect.gen(function* () {
    const client = yield* Effect.acquireRelease(createDisconnected(config), client =>
      client.isReady
        ? close(client)
        : Effect.sync(() => {
            if (client.isOpen) {
              client.destroy()
            }
          }),
    )

    const connecting = yield* connect(client).pipe(
      Effect.tap(() => Effect.logInfo('[Redis]: Connection established.')),
      Effect.forkScoped,
    )

    yield* Fiber.await(connecting).pipe(Effect.timeoutOption(yield* CommandTimeout))

    return client
  })

export const layer = (config: RedisConfig) =>
  Layer.effect(
    Redis,
    make(config).pipe(Effect.tap(() => Effect.logInfo('[Redis]: Connection established.'))),
  )

export const layerConnectingInBackground = (config: RedisConfig) =>
  Layer.effect(Redis, makeConnectingInBackground(config))
