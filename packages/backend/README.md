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

Run one with `pnpm --filter @inzpro/backend <script>`.

| Script             | Does                                                                |
| ------------------ | ------------------------------------------------------------------- |
| `test`             | Runs both test projects, inside `scripts/with-test-services.sh`.    |
| `test:unit`        | Runs the unit tests, which need no services.                        |
| `test:integration` | Runs the integration tests, inside the same script.                 |
| `db:seed`          | Seeds the technical catalogue with the settings of `apps/api/.env`. |
| `db:reset`         | Drops, migrates and seeds the development database.                 |
| `otp`              | Prints the newest local sign-in code.                               |
| `e2e:serve`        | Starts the API that the E2E suite runs against.                     |

## Dependencies

Follow the workspace dependency directions in [architecture-policy.ts](../tools/src/oxlint/architecture-policy.ts). The [architecture guide](../../docs/architecture.md) explains package placement, test exceptions and verification.

## Initial question pool

After migration and reference setup, run `pnpm --filter @inzpro/backend import-candidates /absolute/path/candidates.zip` with the destination database and private file storage configured. Use the [v2 contract](../../docs/candidates.md). The command accepts one archive, up to 50,000 regular entries and 512 MiB expanded, with single-frame images up to 40 megapixels. The producer must inspect text and pixels for identifying material before handoff.

The command validates every file before writing. A validation failure reports a location with zero-based indices. Compare the oral and written totals with the manifest and the sum of inserted and skipped rows. Counts for images cover new uploads. Known ELI documents and path codes are mapped in the proposed catalogue. Unresolved hints remain private. A rerun skips known UUIDs and never updates previous records or publishes questions.
