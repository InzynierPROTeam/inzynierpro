# InżynierPRO V2

An exam preparation platform for Polish building qualifications. The repository is currently in the specification and foundation stage.

- [System specification](https://github.com/InzynierPROTeam/inzynierpro/issues/1)
- [Foundation specification](https://github.com/InzynierPROTeam/inzynierpro/issues/2)
- [Product context and decision map](docs/specifications.md)
- [Domain glossary](GLOSSARY.md)
- [Architecture and domain decisions](docs/adr/)

Specifications and tasks live in GitHub Issues. Before starting work, read the context map and the relevant specification, including deferred scope and open decisions.

Shared development dependencies and the repository-wide scripts live in the root package. Run `pnpm check` to apply available lint fixes and formatting, then check types, tests, and builds. Use `pnpm check:ci` for read-only verification.

A pre-commit hook lints and formats only the staged files. Pull requests run `pnpm check:pr`: formatting, followed by lint with the architecture and naming rules and type checking in parallel on the same runner, followed by the unit tests. Pushes to `dev` and `main` run `pnpm check:ci` (including tests with coverage against real PostgreSQL and Redis and builds), alongside the separate E2E job and the image build with its smoke test. All gates must pass before deployment; a merge can temporarily leave the branch red. A push confined to `docs/` skips CI and deployment; files outside `docs/`, including README files, run the normal checks. See [deployment.md](docs/deployment.md#ci-work-selection) for filtering and cancellation rules.

Every change gets two separate reviews before it merges to `dev`: **standards** (CODING_STANDARDS.md and the ADRs it links) and **spec** (the originating issue and its parent specification). The `code-review` agent skill runs both side by side against a base branch; reviewers read the issue itself rather than a copy of it.

## Local development

Requires Node 26, the pnpm version named by `packageManager` in `package.json`, and Docker with Compose. From a fresh checkout:

```sh
pnpm install --frozen-lockfile
for example in apps/*/.env.example; do [ -e "${example%.example}" ] || cp "$example" "${example%.example}"; done
pnpm --filter @inzpro/api services:up
pnpm --filter @inzpro/api migrate:latest
pnpm --filter @inzpro/api dev
```

An application and its tools run through their workspace: `pnpm --filter <package> <script>` from anywhere, or `pnpm <script>` in its folder. Each application starts on its own, in its own terminal, with its `dev` script (`@inzpro/api`, `@inzpro/platform`, `@inzpro/admin`, `@inzpro/worker`), which first builds the workspace packages it imports. There is no command that starts them all. `pnpm --filter @inzpro/api services:telemetry:up` adds the optional telemetry stack and `pnpm --filter @inzpro/worker worker:status` prints the state of the queues.

`pnpm --filter @inzpro/backend db:reset` drops everything in the development database, migrates it and seeds it again; it takes the options of `db:seed` and refuses to run unless `NODE_ENV=development`. Use it when a pull changes an existing migration, which the migrator never applies a second time. Redis and MinIO keep their contents, so sign in again afterwards.

Open <http://localhost:8001>; the API runs on port 4000 and the staff panel on <http://localhost:8002>. To enter the panel, run `pnpm --filter @inzpro/backend db:seed --admin <your-email>` and keep `http://localhost:8002` in the API's `TRUSTED_ORIGINS`. Migrations run explicitly, not on server restarts. `services:up` also starts MinIO, the local S3-compatible file storage, and creates its private bucket; its console runs on <http://localhost:9001> with the `FILE_STORAGE_*` credentials from `apps/api/.env`.

Sign in at <http://localhost:8001/logowanie>. Request a code and run `pnpm --filter @inzpro/backend otp` to display the latest sign-in code and recipient. With `NODE_ENV=development` all mail goes to the Git-ignored `packages/backend/.outbox/emails.jsonl`, even if a Resend key is set. This file contains plain-text messages and can be deleted to clear the inbox. Staging and production use `NODE_ENV=production` and require `RESEND_API_KEY`. Preview email templates with `pnpm --filter @inzpro/email email:dev` (<http://localhost:3030>). There is no test login shortcut: tests sign in through the same code flow with an in-memory email adapter.

### Google sign-in

Use a Google OAuth **Web application** client. Set both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `apps/api/.env` (server only); without the pair the API offers email sign-in only. The sign-in pages (`/logowanie` on both the platform and the admin panel) still show Google and report an error if the provider is unavailable. Keep credentials out of client env files and source control.

For local development configure the client's authorized JavaScript origins as `http://localhost:8001` and `http://localhost:8002` and its authorized redirect URI as `http://localhost:4000/api/v1/auth/callback/google`. `BETTER_AUTH_URL` is the public API origin, and `TRUSTED_ORIGINS` is the comma-separated list of client origins (including the platform) allowed by Better Auth and CORS. The platform's `VITE_API_URL` must point to that API and `VITE_APP_BASE_URL` to that platform. Google returns to the **API callback**, which establishes the session and redirects to the requested path of the platform or admin panel. OAuth cancellation/failure returns to that application's sign-in page (`/logowanie`, or `/en/sign-in` in the admin panel's English) with a message in the application's language and retains that path for another attempt or email sign-in.

Configure staging and production separately with their exact HTTPS origins and `<BETTER_AUTH_URL>/api/v1/auth/callback/google` redirect URIs; do not reuse the V1 callback path. If the platform and API use sibling subdomains, set `COOKIES_DOMAIN` to their shared domain for the platform's server-side session reads. Use separate Google clients per environment and restrict the consent screen/test users as appropriate for that environment.

New Google identities link by normalized email only when both Google and the local account have verified it. An existing Google account ID always keeps its original owner, including when Google changes the email. Failed linking can be retried after proving the address with an email code. There is no merge/link management screen or trusted-provider bypass.

Automated Google checks cover our authorization URL configuration and callback allowlist; they do not exchange tokens or simulate Google callbacks. After configuring a real client, manually check `/logowanie` → account chooser → Google consent → requested platform page, reload to verify the session, sign out, then try cancellation and an existing email-code account. Without these credentials and a completed browser round trip, real Google smoke remains unverified.

## Tests

Test services run on free ports under a Docker project of their own for each checkout, so several worktrees can test at once. Run the E2E suite alone: next to another full suite its slowest tests exceed their time limits. The other test settings are in the tracked `packages/backend/.env.test` and `apps/worker/.env.test`. Integration tests connect to real PostgreSQL, Redis and MinIO; mail delivery uses an in-memory outbox. Auth tests cover our mounted routes, email sign-in into the protected API, durable session/cache integration, revocation, Redis outages, mail failures, rate-limit storage, logging and CORS. Google checks use test-only credentials to inspect authorization URLs and reject untrusted callbacks, without contacting Google. Better Auth's internal OTP and OAuth/linking behavior is left to the library's tests.

| Command                                                          | Runs                                   | Needs Docker |
| ---------------------------------------------------------------- | -------------------------------------- | ------------ |
| `pnpm test:infra`                                                | the tests of the deployment code       | no           |
| `pnpm exec turbo test:unit`                                      | the unit tests of every workspace      | no           |
| `scripts/with-test-services.sh pnpm exec turbo test:integration` | the integration tests                  | yes          |
| `pnpm test`                                                      | all of the above                       | yes          |
| `pnpm test:e2e`                                                  | Playwright against built applications  | yes          |
| `pnpm test:coverage`                                             | the same as `pnpm test`, with coverage | yes          |

A workspace with tests has a `test:unit` or a `test:integration` script, so that none is left out. Turbo passes a task only the environment variables `turbo.json` names for it: add a new one there.

`pnpm test` (and so `pnpm check`) starts fresh test PostgreSQL, Redis and MinIO, applies migrations, runs the tests and removes the services, even when a test fails. Test data lives only in memory, so every run starts from an empty database. To run a single file, wrap the command the same way:

```sh
scripts/with-test-services.sh pnpm exec turbo test --filter=@inzpro/backend -- src/modules/written-study/testing/StudySessions.integration.test.ts
```

Stop applications with Ctrl+C. Stop development services with `pnpm --filter @inzpro/api services:down`; it preserves volumes.

## Background jobs

The worker is a separate application running the same backend: `pnpm --filter @inzpro/worker dev`, with its settings in `apps/worker/.env`, including the API's Redis address. Jobs are durable in PostgreSQL. [docs/background-jobs.md](docs/background-jobs.md) describes how to add a queue, deployment and diagnosis.

## Deployment and images

Cloudflare build/preview and state bootstrap are documented in [infra/cloudflare/README.md](infra/cloudflare/README.md). The coordinated API, worker, platform and admin release and readiness gate are in [docs/deployment.md](docs/deployment.md).

`apps/api/Dockerfile` and `apps/worker/Dockerfile` build the production images from the repository root:

```sh
docker build -f apps/api/Dockerfile -t inzpro-api .
docker build -f apps/worker/Dockerfile -t inzpro-worker .
```

`turbo prune` keeps only the application and its workspace packages, and the `Dockerfile.dockerignore` beside each Dockerfile limits the build context. After the build, `packages/backend/scripts/TraceRuntime.ts` traces the files node can load from the application's entry points and the migrations, so an image ships those files instead of every production dependency. Files read at runtime through package exports, such as the email theme CSS, are listed in that script; add new ones there. Both images run as the `node` user without npm. The API applies migrations before the server starts and reports health from `/api/v1/health-check`; the worker has no HTTP port. Configure them with the variables from `apps/api/.env.example` and `apps/worker/.env.example`.

A merge to `dev` deploys staging and a merge to `main` production through Docker Hub and Dokploy; [docs/deployment.md](docs/deployment.md) describes the flow, the operator setup, rollback and the backup plan.

## Onboarding, paths and session preview

After applying migrations, seed the small development dataset explicitly:

```sh
pnpm --filter @inzpro/api migrate:latest
pnpm --filter @inzpro/backend db:seed
```

Sign in and open `/pierwsze-kroki`. Choose specialization, qualification kind, scope, exam access and a mandatory target session. The URL restores the draft; no assignment exists until confirmation. The backend validates the entire configuration and commits the assignment and initial goal in one transaction; the client saves its selection locally. Repeated confirmation returns the existing assignment without overwriting it.

`/profil/sciezki`, linked from the profile, manages the paths: select, add, edit the exam goal, extend written/oral access to both, archive and restore. Target changes append goal versions; archive preserves history; each client independently falls back to its first available active assignment. A past exam date does not expire access. Personal oral dates override the labelled approximate oral-planning date on the target session.

`/start` resolves the account-scoped web cookie against the full assignment list fetched by an ordinary query. Accounts can have at most five assignments, including archived ones. A missing or invalid cookie is immediately replaced with the first active assignment. GET /preparation/paths orders assignments by assignment `updated_at` descending and is shared by profile and navigation through an ordinary query; there is no server-side selected-path table or endpoint. `/pisemny` shows documents with personal coverage and read-only preview; `/ustny` lists the oral categories with oral round progress and runs oral study sessions ([docs/oral-study.md](docs/oral-study.md)). A missing exam-part permission offers explicit free extension to both and stays on the originally requested page after access refresh. API policies enforce the same permissions independently of the UI.

The development dataset uses Polish chamber names, construction and architectural qualifications (63 paths), two reference documents and ten authored questions with answers and explanations based on the cited legal sources. Exam session dates come from the chambers' published schedules, with later estimates flagged as unconfirmed. Each question has a stable identity and immutable published revisions: one question has a later cosmetic revision and one a substantive revision, to check how each affects learning-round coverage. Paths share questions and revisions; the second path has three Building Law questions, so its learning round can be finished by hand in a few minutes. The dataset is demonstrative: each new feature extends it with its own data until the V1 import (stage 5 of #1). Repeated seeding updates catalogue labels and upgrades the previous technical question revisions without rewriting published content. No V1 production data is imported. With `pnpm --filter @inzpro/backend db:seed --demo <email>`, the seed also gives that account demo learning data, creating the account when it does not exist yet and naming it Jan Kowalski while its name is empty: written access to the first technical path and oral access to the second, each with five earlier days of daily plan history, the matching covered questions and the streak activity those answers add up to, plus learning XP and a badge. It also seeds five ranked learners with XP across the current week and month and the month before, on two seeded exam sessions, earned badges and one private profile, so the ranking and public profiles can be checked by hand. Sign in with that e-mail as usual. `db:seed --admin <email>` gives an account the admin role, creating it when missing, so you can open the admin panel with it. It also creates a sample editorial queue with grouped reports, recalled questions, an app issue and manual tasks. Both arguments are optional, work together, also for the same e-mail, and repeated runs add nothing twice. Without them the seed creates the catalogue only. Test databases get the catalogue only.

The backend uses CQRS in one PostgreSQL database. Query/command operations depend on reader/repository ports; application policies check active membership and exam part using PostgreSQL on each material request. Each module keeps its transport in `http/`. Personal category/document data is combined in one response and cached only by TanStack Query under account/path/request keys. Authenticated HTTP responses are private and not stored by browser/shared HTTP caches. No server-side learning-data Redis cache is introduced.

`written_question_coverage` is the persisted private read projection for the combined catalogue/progress response. Answering in a study session updates it in the same transaction as the learning evidence.

Run this slice in the separate test environment:

```sh
scripts/with-test-services.sh pnpm exec turbo test --filter=@inzpro/backend -- src/modules/written-study/testing/StudySessions.integration.test.ts src/modules/preparation/testing/Paths.integration.test.ts
pnpm exec turbo test --filter=@inzpro/platform -- src/features/learningSession src/features/onboarding
pnpm check
```

API tests use real PostgreSQL, Redis and authenticated sessions. React tests use the actual router, client and query stack against a controlled HTTP boundary, covering URL restoration, dependent choices, explicit confirmation and denied access/extension. Browser flows across pages are covered by Playwright in `apps/e2e` (`pnpm test:e2e`).

Exam preparation is divided into `qualifications`, `preparation`, `learning-content`, `written-study` and `oral-study`. Public catalogue groups live at `/api/v1/qualification-paths` and `/api/v1/exam-calendar`; private groups live at `/api/v1/preparation` and `/api/v1/study`. See ADR-0012 for ownership, ADR-0014 for dates and ADR-0025 for goal versions. Local PostgreSQL and Redis ports can be configured with `POSTGRES_PORT` and `REDIS_PORT` when V1 is running alongside V2.
