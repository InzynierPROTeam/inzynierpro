import { Context, Data, Duration, Effect, Layer, Schema } from 'effect'

import { Redis } from './index.js'

const millisPerSecond = 1000

// EXTERNAL: a script may touch only the keys it declares and shares one clock only through Redis TIME.
const TOKEN_BUCKET_SCRIPT = `
local key = KEYS[1]
local tokens = tonumber(ARGV[1])
local refillMs = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])

local time = redis.call('TIME')
local now = tonumber(time[1]) * 1000 + math.floor(tonumber(time[2]) / 1000)
local bucket = redis.call('HMGET', key, 'tokens', 'refilledAt')
local current = tonumber(bucket[1])
local lastRefill = tonumber(bucket[2])

if not current or not lastRefill then
  current = limit
  lastRefill = now
end

local elapsed = now - lastRefill
if elapsed > 0 then
  local refillAmount = math.floor(elapsed / refillMs)
  if refillAmount > 0 then
    current = math.min(current + refillAmount, limit)
    lastRefill = lastRefill + (refillAmount * refillMs)
  end
end

local remaining = current - tokens

redis.call('HSET', key, 'tokens', remaining < 0 and current or remaining, 'refilledAt', lastRefill)
redis.call('PEXPIRE', key, refillMs * limit)
return { remaining, current, now }
`

const ScriptReply = Schema.Tuple([Schema.Int, Schema.Int, Schema.Int])

export class RateLimitExceeded extends Data.TaggedError('RateLimitExceeded')<{
  readonly limit: number
  readonly retryAfterSeconds: number
  readonly resetAtUnixSeconds: number
}> {
  override get message() {
    return 'Rate limit exceeded.'
  }
}

export class RateLimiterStoreError extends Data.TaggedError('RateLimiterStoreError')<{
  readonly cause: unknown
}> {
  override get message() {
    return 'Rate limiter store operation failed.'
  }
}

export type RateLimitResult = {
  readonly limit: number
  readonly remaining: number
  readonly resetAtUnixSeconds: number
}

export type RateLimitConsumeOptions = {
  readonly key: string
  readonly limit: number
  readonly window: Duration.Input
}

export class RateLimiter extends Context.Service<
  RateLimiter,
  {
    readonly consume: (
      options: RateLimitConsumeOptions,
    ) => Effect.Effect<RateLimitResult, RateLimitExceeded | RateLimiterStoreError>
  }
>()('RateLimiter') {}

export const layer: Layer.Layer<RateLimiter, never, Redis> = Layer.effect(
  RateLimiter,
  Effect.gen(function* () {
    const redis = yield* Redis

    return RateLimiter.of({
      consume: Effect.fn('Redis.RateLimiter.consume')(function* (options: RateLimitConsumeOptions) {
        const windowMs = Duration.toMillis(Duration.fromInputUnsafe(options.window))
        const refillMs = Math.max(1, Math.floor(windowMs / options.limit))

        const reply = yield* Effect.tryPromise({
          try: () =>
            redis.eval(TOKEN_BUCKET_SCRIPT, {
              keys: [options.key],
              arguments: ['1', String(refillMs), String(options.limit)],
            }),
          catch: cause => new RateLimiterStoreError({ cause }),
        })

        const [remaining, available, now] = yield* Schema.decodeUnknownEffect(ScriptReply)(
          reply,
        ).pipe(Effect.mapError(cause => new RateLimiterStoreError({ cause })))

        if (remaining < 0) {
          return yield* new RateLimitExceeded({
            limit: options.limit,
            retryAfterSeconds: Math.max(1, Math.ceil((-remaining * refillMs) / millisPerSecond)),
            resetAtUnixSeconds: Math.ceil(
              (now + (options.limit - available) * refillMs) / millisPerSecond,
            ),
          })
        }

        return {
          limit: options.limit,
          remaining,
          resetAtUnixSeconds: Math.ceil(
            (now + (options.limit - remaining) * refillMs) / millisPerSecond,
          ),
        }
      }),
    })
  }),
)
