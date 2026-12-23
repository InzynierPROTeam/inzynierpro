# @inzpro/backend

All backend code: modules, the HTTP application, the job consumers, the database and its migrations. `apps/api` and `apps/worker` run it.

**Runtime:** Server-side Node.

[docs/backend.md](../../docs/backend.md) describes the layout and standards. Environment files are loaded by the applications and by the scripts of this package, never by its code. No frontend and no E2E code imports this package.

## Usage

The package has four exports:

```ts
import { migrate } from '@inzpro/backend/database'
import { httpServerLayer } from '@inzpro/backend/http'
import { processTelemetryLayer } from '@inzpro/backend/telemetry'
import { workerLayer } from '@inzpro/backend/worker'
```

## Scripts

| Script             | Does                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------ |
| `test`             | Runs all three test projects, inside `scripts/with-test-services.sh`.                |
| `test:unit`        | Runs the unit tests, which need no services.                                         |
| `test:integration` | Runs the integration tests, inside the same script.                                  |
| `test:legacy`      | Runs the HTTP tests of modules not rewritten yet, inside the same script.            |
| `db:seed`          | Seeds the technical catalogue with the settings of `apps/api/.env` (`pnpm db:seed`). |
| `db:reset`         | Drops, migrates and seeds the development database (`pnpm db:reset`).                |
| `otp`              | Prints the newest local sign-in code (`pnpm otp`).                                   |
| `e2e:serve`        | Starts the API that the E2E suite runs against.                                      |

## Dependencies

Follow the workspace dependency directions in [architecture-policy.ts](../tools/src/oxlint/architecture-policy.ts). The [architecture guide](../../docs/architecture.md) explains package placement, test exceptions and verification.
