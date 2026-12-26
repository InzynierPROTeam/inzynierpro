# @inzpro/redis

Redis connection infrastructure shared by backend packages and entrypoints.

**Runtime:** Server-side Node.js.

Provide the `Redis` service as a scoped layer: the connection opens when the layer is built and closes with its scope. A command fails after `CommandTimeout`, one second unless a layer provides another. `layer` waits for the first connection. `layerConnectingInBackground` waits for it at most that long and then keeps connecting on its own, so a process with other work can start while Redis is down; its commands fail until the connection is ready. Key layouts and caching rules remain with the code that owns the data. Client applications must not import this package.

`@inzpro/redis/rate-limiter` provides the `RateLimiter` service: an atomic token bucket in a Lua script, one key for each bucket, timed by the Redis server. Callers own the key layout, limits and what to do when Redis is unavailable.

## Usage

```ts
import { layer as RedisLayer, Redis } from '@inzpro/redis'
import { layer as RateLimiterLayer, RateLimiter } from '@inzpro/redis/rate-limiter'
```

## Dependencies

Follow the workspace dependency directions in [policy.ts](../tools/src/oxlint/architecture-policy.ts). The [architecture guide](../../docs/architecture.md) explains package placement, test exceptions, wildcard exports, and verification.
