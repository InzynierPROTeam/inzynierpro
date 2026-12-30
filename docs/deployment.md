# Deployment

How the API, the worker and the frontends reach staging and production, and what an operator configures before the first deployment. Decisions live in [ADR-0017](adr/0017-hosting-infrastructure-and-deployment.md). The Cloudflare state/bootstrap and domain configuration of the platform and the admin panel are in [infra/cloudflare/README.md](../infra/cloudflare/README.md).

## Flow

```text
feat/* ──PR──▶ dev ──CI──▶ staging images ──Docker Hub webhook──▶ Dokploy staging
dev ────PR──▶ main ──CI──▶ production images ──Docker Hub webhook──▶ Dokploy production
```

As in V1, CI builds the images and pushes them to Docker Hub, and Docker Hub's webhook tells Dokploy to pull them. There is no custom Dokploy provider and CI holds no Dokploy credentials.

1. A code push to `dev` or `main` starts the full quality gates (`check`, `e2e`) and the job that builds and [smoke-tests](#image-smoke-test) the API and worker images. These need no environment configuration and run whether or not the GitHub environments are set up. Alongside them, a preflight checks that the environment has the required public deployment variables, image names and configured deployment secrets. It needs no checkout or dependencies and receives only presence flags for secrets, never their values. Once it passes, CI builds the environment-configured Cloudflare platform and the environment-configured admin panel. Missing settings fail the preflight, so neither frontend is built and nothing is deployed. Builds upload artifacts for this workflow run and commit; they do not publish images or change live environments. API and worker images embed the full commit SHA in `RELEASE_SHA`.
2. Once all gates and builds pass, one `deploy` job owns the environment's release queue. It skips a superseded commit before changing anything, downloads that run's artifacts and checks the platform and admin manifests against the revision, stage and environment configuration. Staging and production have separate queues with `cancel-in-progress: false`; newer releases never cancel a running release. GitHub keeps only the newest pending release.
3. The release loads the prebuilt images and pushes `<API_IMAGE>`, then `<WORKER_IMAGE>`, as the commit SHA and `latest`. Only the `latest` webhook may trigger Dokploy; confirm its tag filter during setup. Registry credentials are used only by this release job. No build runs in the release job.
4. Dokploy pulls the images. The API container runs the module migrations in one transaction, then the job queue's own, before listening. A failed migration rolls back and the new API never starts; the previous API remains available. The worker does not migrate. Dokploy can start it independently before the migration finishes; on a database without the queue table it stops and is restarted, and jobs that fail against the old schema retry ([background-jobs.md](background-jobs.md)).
5. CI polls `<VITE_API_URL>/api/v1/health-check` every two seconds, requiring HTTP 200, `status: ok` and `x-release-sha` equal to this release's full SHA. A still-healthy previous API, redirect or error cannot satisfy the gate. The response is `Cache-Control: no-store`; requests bypass caches. `scripts/wait-for-api.sh` makes at most 120 attempts with a five-second request timeout (under fourteen minutes even if every request times out).
6. Immediately after that readiness confirmation, Alchemy uploads the already built platform and admin artifacts. It never rebuilds here. A failed readiness gate blocks Cloudflare deployment and fails the release; the previous platform and admin remain live. The queue is held until this release finishes or fails, including the readiness wait, the Cloudflare deployment and the [worker check](#worker-check). No following release may publish images while an earlier one waits.
7. Last, CI [checks that the worker runs this release](#worker-check). This check comes after the frontends, so a failing worker never holds them back, but it fails the release run.

An API migration is completed before the process can return the matching health revision. This is a deployment gate, not a database/Redis diagnostic on every health request. The worker's asynchronous Dokploy rollout is not a frontend readiness prerequisite. Before public launch, test the actual proxy/DNS, webhook filtering, start-first rollout, migration rollback, API readiness signal and worker check on staging.

As in V1, the API container is the migration step (ADR-0017). That holds while the API runs as a single replica.

Not verified until an operator has configured the environments: Dokploy, the Docker Hub webhooks, Swarm rollback on a failed start, domains and TLS, Google OAuth, Resend, backups and restore. Configuration being in the repository does not mean anything was provisioned or deployed.

## Worker check

The worker serves no HTTP and CI reaches only the public API, so the worker reports the release it runs through Redis ([background-jobs.md](background-jobs.md#release-report)). A worker reports only once it has been healthy for four minutes. `GET <VITE_API_URL>/api/v1/health-check/worker` answers `{"status":"ok"}` while a worker of the API's own release reports, `{"status":"unavailable"}` otherwise, and 500 when the API cannot reach Redis. It carries `x-release-sha` and `Cache-Control: no-store` like the health check, and tells nothing else.

After the frontends are deployed, `scripts/wait-for-api.sh <VITE_API_URL> <sha> worker` asks it every five seconds, requiring HTTP 200, `status: ok` and this release's `x-release-sha`. It makes at most 120 attempts with a five-second request timeout: about ten minutes when requests answer at once, which covers the worker's start and its four healthy minutes, and under twenty if every one times out.

The API health check does not look at the worker: the API rollout and the frontends never wait for it, and a missing worker or a Redis outage leaves that check as it was.

A failed worker check means that the API, the platform and the admin of this release are live, but no healthy worker of it reported in time. Jobs then wait, or are still taken by a previous worker that Dokploy kept or rolled back to. Check the `worker` application's deployment and logs in Dokploy, that the API can reach Redis, that the worker's `REDIS_URL` points to the same Redis as the API's, and `node dist/status.js` in its container. After repairing it, re-run the failed `deploy` job, or release a fix. A re-run verifies only while that release is still the branch head and its artifacts are kept (two days). Once a later code change is on the branch, the job skips the superseded release and passes without checking anything, so read the successor's run instead.

## CI work selection

`check.yml` runs on every PR, documentation-only ones included, and on code pushes to `dev` and `main`. On a PR its `check` job runs `pnpm check:pr`: formatting, then concurrent lint and types, then the unit tests, on one runner. `dev` requires `check` to pass before a merge; `main` has no branch protection. PRs skip the deployment preflight and need no environment configuration. On a push, only the platform and admin builds and the deployment wait for the preflight. Feature branch pushes without an open PR do not trigger CI. Code pushes to `dev` and `main` run all tests with coverage, builds, the [image smoke test](#image-smoke-test) and E2E before the existing release gates. Integration tests remain uncached. E2E uses two workers on the same runner; independent jobs still run in parallel.

Pushes to `dev` and `main` use GitHub Actions `paths-ignore: ['docs/**']`, so a push confined to `docs/` skips the whole workflow. PRs have no path filter, because repository tests read the documentation. There is no separate classification script or job.

Concurrency is per verification/build job, never per workflow. A newer revision cancels stale work on the same PR or branch, while deployment retains its separate, non-cancelling environment queue. A docs-only push does not start a workflow and therefore cannot cancel earlier verification. Before deployment, a Git diff excluding `docs/` skips a superseded code revision; an already verified release may still deploy if subsequent changes affect only `docs/`. Artifacts and readiness still refer to the original verified commit SHA.

The image job uses one Buildx Bake invocation for both Docker targets. Their identical tool stage is built once, but each image prunes the workspace to its own application, installs and compiles by itself and keeps its own GitHub Actions layer cache; images are uploaded together as `images-<sha>`. The `check`, `e2e`, `build-platform` and `build-admin` jobs set up through `.github/actions/setup`, which creates the env files from their examples and restores the Turbo cache. The images install the latest pnpm and Turbo on purpose (an owner decision): neither is pinned there. Pure TypeScript package builds do not depend on frontend deployment variables; `apps/platform/turbo.json` includes `VITE_*` and `NODE_ENV` in the platform build hash, so changing origins rebuilds the frontend while shared compilation remains reusable. The E2E platform uses local URLs and cannot substitute for the environment-specific release artifact.

To verify savings after rollout, compare recent equivalent PR and code-push runs separately: job and step durations, total elapsed time, summed runner job durations, cancelled work and cache hits. GitHub billing rounds usage separately; summed durations are not an invoice. Compare cold and warm cache runs, and keep failed configuration/deployment runs separate from successful releases. Local checks cannot establish GitHub runner savings; measure them after merging this workflow.

## Image smoke test

`scripts/smoke-images.sh <api image> <worker image>` starts PostgreSQL, Redis and MinIO of `docker-compose.test.yml` under a project of its own and runs each image with its production configuration. The API must migrate the empty database, pass its health check and answer from the database; the worker must pass its health check, report its queues and be reported by the API as running the same release, so the test takes over four minutes. Each image must read a PDF with the traced PDF files, and stop on `SIGTERM`. No e-mail or other external request is made.

On a push to `dev` or `main`, `build-images` loads the two images it has just built and runs this script before uploading them. `deploy` needs that job, so an image that fails is never published.

## Operator setup

Do this once per environment, `staging` and `production`. Keep their data, secrets and configuration separate: separate Dokploy projects, databases, Docker Hub accounts, GitHub environments, OAuth clients and API keys. No secret belongs in the repository.

### Docker Hub

A free Docker Hub account holds one private repository, so, as in V1, every image has an account of its own: four accounts for the API and worker images of staging and production.

1. In each account, create its one private repository, for example `<staging-api-account>/api-staging`.
2. In each account, create an access token with read and write access for CI, and a read-only one for Dokploy.

### Dokploy

In a project of its own per environment:

1. **PostgreSQL 19** database service using `ghcr.io/inzynierproteam/postgres:19-sjp20261204`.
   After the first workflow publication, set the GHCR package visibility to public and verify an anonymous pull.
   For an existing PostgreSQL 19 service, verify a backup, stop writers, keep the same volume and mount path, switch the image and restart. Deploy the API to apply migrations before restarting the worker.
   For PostgreSQL 18, restore a logical dump into a fresh 19 volume first. Never mount an 18 data directory directly on 19. Note its internal connection URL.
2. **Redis 7** database service with a password. Note its internal URL.
3. **Application `api`**: provider Docker, image `<API_IMAGE>:latest`, registry credentials of the API image's account with its read-only token.
   - Environment: the variables of `apps/api/.env.example` with this environment's values. `NODE_ENV=production`, `PORT=4000`, `DATABASE_URL` and `REDIS_URL` from steps 1–2, `BETTER_AUTH_URL` the public API origin, `TRUSTED_ORIGINS` the platform and admin origins separated by a comma, `ADMIN_URL` the admin origin, where [MCP clients](mcp.md) are sent to sign in, `BETTER_AUTH_SECRET` (`openssl rand -base64 32`), `RESEND_API_KEY`, the Google client of this environment, `COOKIES_DOMAIN`, the environment's private R2 bucket as `FILE_STORAGE_ENDPOINT` (`https://<account-id>.r2.cloudflarestorage.com`), `FILE_STORAGE_REGION=auto`, `FILE_STORAGE_BUCKET` and an R2 API token's `FILE_STORAGE_ACCESS_KEY_ID` and `FILE_STORAGE_SECRET_ACCESS_KEY` with object read and write on that bucket only, and, behind Cloudflare, `TRUSTED_CLIENT_IP_HEADER=cf-connecting-ip`. Optional `OTEL_*` with `deployment.environment.name=staging|production`. The bucket's CORS policy has two rules, because the browser reads and uploads signed file addresses directly: `GET` and `HEAD` from the platform and admin origins (the same values as `TRUSTED_ORIGINS`) with the `Range` request header and the `Accept-Ranges`, `Content-Length` and `Content-Range` response headers exposed, for the in-app PDF viewer, and `PUT` from the admin origin with the `Content-Type` request header, for image uploads ([rich-content.md](rich-content.md#image-upload)). Local MinIO allows those origins for every method.
   - Domain: the public API host with HTTPS, container port 4000.
   - Swarm settings, update config: `{"Parallelism": 1, "Order": "start-first", "FailureAction": "rollback", "Monitor": 120000000000}`. The new task must pass the image's health check, which it reaches only after migrating, before the old one stops; a task that fails, for example on a migration, rolls back.
   - Keep one replica, so a single process migrates. Do not override `RELEASE_SHA` in Dokploy: it is baked into the image and identifies the running code. Never cache `/api/v1/health-check` or `/api/v1/health-check/worker` at the proxy; preserve their `x-release-sha` response header.
   - Enable auto deploy and copy the webhook URL.
4. **Application `worker`**: image `<WORKER_IMAGE>:latest`, registry credentials of the worker image's account with its read-only token, no domain.
   - Environment: `NODE_ENV`, `LOG_LEVEL`, `DATABASE_URL`, then `REDIS_URL` and the `FILE_STORAGE_*` variables with the same values as the `api` application, and the optional `OTEL_*` variables only. The worker does not start without them; it uses Redis to end the login sessions of deleted accounts and to report its release, so it must be the API's Redis. Do not override `RELEASE_SHA` here either. On an existing environment, add `REDIS_URL` before deploying the image that needs it.
   - Swarm settings: the same update config. The worker serves no HTTP; the health check of its image reads its heartbeat ([background-jobs.md](background-jobs.md#supervision-and-health)), so keep it enabled. Two workers may overlap briefly during an update; jobs are safe with several workers ([background-jobs.md](background-jobs.md)).
   - Enable auto deploy and copy the webhook URL.
5. In each Docker Hub repository, add a webhook with the matching application's URL. Dokploy deploys only when the pushed tag matches the configured one (`latest`), so the SHA tags do not trigger a second deployment; check this on staging.

### GitHub

1. Create the environments `staging` (deployment branch `dev`) and `production` (deployment branch `main`).
2. In each, add the environment's accounts as secrets: `API_DOCKERHUB_USERNAME` and `API_DOCKERHUB_TOKEN` for the API image, `WORKER_DOCKERHUB_USERNAME` and `WORKER_DOCKERHUB_TOKEN` for the worker image, each token the read-write one. Add the variables `API_IMAGE` and `WORKER_IMAGE`: the repositories, with their account, without a tag, for example `<staging-api-account>/api-staging`.
3. Add the Cloudflare environment variables and secret from [infra/cloudflare/README.md](../infra/cloudflare/README.md), and bootstrap the state store separately. `build-platform` and `build-admin` need only public configuration; `CLOUDFLARE_API_TOKEN` is passed only to the final deployment step.
4. Changes arrive by human-approved pull request. On `dev`, require the `check` status, apply the rule to administrators and keep force pushes and deletion off. GitHub requires no approving review, and `main` has no branch protection. The full `check`, the image smoke test and `e2e` gate deployment after the merge; E2E is deliberately a post-merge deployment gate.

Builds are parallel and may finish before checks; only the coordinated release promotes their artifacts. The first push to `dev` after setup deploys staging. Verify the Google and email sign-in by hand ([README](../README.md#google-sign-in)) before promoting to `main`.

### First administrator

Once per environment, after the first deployment ([ADR-0028](adr/0028-admin-application-roles-and-staff-permissions.md#first-administrator)):

1. Sign in to the platform with the administrator's e-mail, so the account exists.
2. Add `ADMIN_BOOTSTRAP_TOKEN` (`openssl rand -base64 32`) to the API application's environment in Dokploy and redeploy it. The variable is optional: without it the endpoint does not exist.
3. Give the account the admin role:

   ```sh
   curl -X POST "<VITE_API_URL>/api/v1/admin/bootstrap" \
     -H "Authorization: Bearer $ADMIN_BOOTSTRAP_TOKEN" \
     -H 'Content-Type: application/json' \
     -d '{"email":"<administrator-email>"}'
   ```

4. Remove `ADMIN_BOOTSTRAP_TOKEN` and redeploy. The endpoint refuses anyway once someone is an admin.
5. Open the admin origin and add the rest of the team in the Team section.

## Rollback

Migrations only go forward. To return to an earlier version, revert the change and merge it through `dev` and `main`, as any other change. In an emergency, point the Dokploy application at an earlier `<image>:<sha>` tag, as long as that version works with the current schema; restore the `latest` tag before the next deployment.

## Backups and restore

The databases run on the VPS, so backups must not stay on it. Required before the first public production launch (ADR-0017):

1. A backup plan: Dokploy's PostgreSQL backups on a schedule to an S3-compatible destination outside the VPS, for example a Cloudflare R2 bucket for each environment, with retention, acceptable data loss and restore time set for the product stage. Redis is not backed up: it holds Better Auth's secondary storage (session cache, pending sign-in codes) and rate limits. Losing it may make users request a new code or sign in again.
2. A successful restore test in a separate environment: restore the latest PostgreSQL backup into a new database, point a staging API at it, check `/api/v1/health-check` and sign in with an existing account. Record the date, backup and result.
3. Once R2 files and Alchemy state exist, the plan and the test cover them too, including that files referenced by restored metadata exist.

Until the restore test is recorded, production is not public, regardless of a successful deployment.
