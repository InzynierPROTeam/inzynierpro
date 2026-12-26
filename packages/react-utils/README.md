# @inzpro/react-utils

Shared React integrations and client lifecycle helpers.

**Runtime:** React on web, with environment-independent query helpers reusable by native clients.

Own QueryClient factories, browser theme subscriptions and back-navigation tracking over TanStack Router history. Server query caches are isolated per request. Browser theme helpers are imported through their own subpaths, so native consumers can use the query helpers independently. Keep HTTP transport in api-client.

`current-time` gives components one current time for the server render and hydration. The application provides the server's time through `RenderTimeProvider`.

`tanstack-start/cookies` adapts the shared browser-utils cookie policy to TanStack Start server requests and browser calls. Import this subpath only from Start applications. Lifetimes use Effect `Duration`; security attributes stay in browser-utils. `canSsrWithCookies` lets routes defer cookie-dependent guards to the browser when an external entry may omit Strict cookies.

## Usage

```ts
import { getQueryClientFactory } from '@inzpro/react-utils/react-query/web'
```

## Dependencies

The permitted workspace directions are defined in [policy.ts](../tools/src/oxlint/architecture-policy.ts). Follow the [architecture guide](../../docs/architecture.md) for imports, wildcard exports, test exceptions and verification.
