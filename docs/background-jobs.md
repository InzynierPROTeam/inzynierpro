# Background jobs and the worker

How the backend runs durable background jobs, and how an operator starts the worker and diagnoses it. Decisions live in [ADR-0012](adr/0012-modular-monolith-and-data-ownership.md) (durable jobs), [ADR-0017](adr/0017-hosting-infrastructure-and-deployment.md) (deployment) and [ADR-0022](adr/0022-diagnostics-and-telemetry.md) (telemetry).

## How it works

The HTTP API (`apps/api`) and the worker (`apps/worker`) are two applications that run one backend, `packages/backend`. They share modules, configuration (`src/runtime/config/Environment.ts`) and telemetry (`src/runtime/observability/Observability.ts`), and each exports under its own `service.name` (`inzpro-api`, `inzpro-worker`).

Jobs use Effect's `PersistedQueue` with its PostgreSQL store, wrapped by `src/runtime/jobs/JobQueue.ts`. There is no broker and no extra service:

- A job is a row in `background_jobs`, so it survives restarts of every process.
- A worker claims a job with `FOR UPDATE SKIP LOCKED` and keeps a lock on it while the handler runs. Several workers can run side by side, and each runs one job of a queue at a time.
- A failed attempt is retried after an exponential back-off until the queue's `maxAttempts`; then the job stays in the table as `failed` with its last failure. Failed jobs are removed after 365 days and completed ones after 30 days.
- On SIGTERM the worker interrupts the running handler and releases its job without counting the attempt. If a worker dies without releasing, the next worker takes the job once the lock expires (two minutes), and the lost attempt counts.
- A handler whose job is out of date returns `jobSkipped`, and the job is logged and traced as skipped instead of completed.
- Delivery is at least once. A handler must make its effect idempotent, keyed by the job ID, which stays the same on every delivery, for example with a unique key and `ON CONFLICT DO NOTHING`. Offering a job with an explicit `id` that already exists is ignored while that job is still in the table, that is, for 30 days after it completed or 365 days after it failed. No producer depends on offering a failed ID again: a periodic job takes the ID of the next period, the account cleanup is offered again under a dated ID, and an expired exam also finishes when it is read.
- A job keeps the trace of the operation that offered it: the worker's `Jobs.JobQueue.process` span continues that trace, so an API request ID (the trace ID) leads to the jobs it created. This correlation needs the OTLP exporter: logs exported over OTLP carry the trace ID, while the production stdout JSON logs do not.

`src/runtime/jobs/JobQueue.integration.test.ts` proves on PostgreSQL that a job follows the transaction that offers it: a rollback removes it, a failed write of the job removes the change, and no worker sees it before the commit. It also proves that a job comes again under the same ID when a worker stops before acknowledging it, and goes to one of two parallel workers. It covers retries and their growing delays, the release of a job by a stopping worker without counting the attempt, the job of a killed worker, trace correlation and a consumer that fails when its queue does.

### The job table belongs to Effect

`background_jobs` is not defined by our migrations. Effect owns it and its own versioned migrations, tracked in `background_jobs_migrations`. `migrate` from `runtime/database/Migrator.ts` runs them after ours, so the API container and `pnpm --filter @inzpro/api migrate:latest` apply them; the API and the worker only use the table and never migrate when they start. An upgrade of `effect` can change this table with the next migration run, so read the `PersistedQueue` changes in its changelog before upgrading. Our migrations never touch these two tables.

## Queues

- `candidate-expiries` (`editorial-work`) releases expired two-hour claims and records the return to new in candidate history. Workers offer one sweep per hour with ID `candidate-expiry-<hour since the epoch>`. Reads and claims also release expired work. Repeating the sweep leaves active claims untouched.

- `mock-exam-attempt-deadlines` (`mock-exams`): finishes a mock exam attempt at its deadline when nobody returns to it ([mock-exams.md](mock-exams.md#clock-and-timeout)).
- `account-cleanups` (`account-deletion` workflow): ends a deleted account's login sessions, then removes its private data and the account itself ([architecture.md](architecture.md#api-modules)). The account is removed only after its sessions have ended, so while Redis is unavailable the job fails and is retried. The deletion request offers it in its transaction with the job ID `account-cleanup-<user ID>`, and a delivery for an account that is not pending deletion changes nothing.
- `account-cleanup-recoveries` (`account-deletion` workflow): offers the cleanup again for every account that has waited for it for more than an hour, so one that failed every attempt does not stay blocked. The worker offers the run every hour with the job ID `account-cleanup-recovery-<Warsaw date>`, and each cleanup it offers has the job ID `account-cleanup-<user ID>-<Warsaw date>`, so an account gets one new round of attempts a day.
- `material-update-runs` (`material-updates`): collects each path's MaterialUpdate and notifies its learners once a day. The worker offers the day's run every hour with the job ID `material-update-run-<Warsaw date>`, delayed until 06:00 Europe/Warsaw, so restarts and several workers offer it once.

- `chamber-data-checks` (`chamber-data-checks` workflow): compares the chamber records learners see with their age and the next session, then opens, updates and closes `chamber_data_check` work items. The worker offers the day's run every hour with a job ID per Warsaw date, so restarts and several workers run it once.
- `content-upload-purges` (`runtime/storage`): removes objects that have been pending for 24 hours: staged uploads ([rich-content.md](rich-content.md#image-upload)) and files written by an operation that never recorded them. A file that cannot be removed is logged, keeps its pending entry for the next run and does not stop the others; after the last file the job fails, so it is retried and a storage outage leaves a failed job. The worker offers the purge every hour with the job ID `content-upload-purge-<hour since the epoch>`, and running it again changes nothing.
- `redaction-purges` (`submissions`): deletes the originals of redacted text that are older than 30 days (ADR-0029). The worker offers the sweep every hour with the job ID `redaction-purge-<hour since the epoch>`, and running it again changes nothing.

- `eli-base-text-builds` (`sources`, handled by `source-editorial`): imports a base text from ELI, stores its official PDF, and records the draft edition and validation report. Jobs carry a build ID. Repeated delivery reuses a committed edition, and the content upload purge removes a PDF left behind by a worker that stopped before committing.

## Adding a queue

[backend.md](backend.md#jobs-and-the-worker) places the files and says where a queue is registered. A queue is made with `makeJobQueue`: a name, the payload Schema, `maxAttempts` and optionally `retrySchedule`. A handler receives the payload and `{ id, attempts }`.

Backlog reports, the gauge and `worker:status` cover every queue in the table, so they need no change. Payloads and failures are stored in the table and failures are logged, so they must not contain secrets or private content: pass IDs and load the data in the handler. A payload that no longer matches its schema, for example after a schema change, fails at once, without reaching the handler, with the decoding error as its last failure, and that error can quote the stored values; with ID-only payloads it quotes only IDs.

## Supervision and health

The worker supervises the backlog reading and every consumer started by `startJobConsumers`. One that fails or dies is logged as `Worker consumer failed and will restart` with `app.worker.consumer`, and restarts after a delay that doubles from one second to one minute; the others keep running. The delay starts again at one second once five minutes pass without a failure. A queue consumer fails when the queue does, such as when the result of an attempt cannot be saved; a failed handler does not fail the consumer, because the queue retries the job.

The worker writes a heartbeat every 15 seconds to `WORKER_HEARTBEAT_FILE` (default `/tmp/inzpro-worker-heartbeat.json`) while all of these hold:

- The backlog was read successfully in the last three minutes. It is read every minute, so consumers that loop against an unreachable database stop the heartbeat. The first heartbeat follows the first successful read, so a worker that never reaches the database writes none.
- No consumer keeps failing, that is, failed three times with less than five minutes between failures. The window is that wide because a failure can take minutes to show: Effect retries saving the result of an attempt for two minutes, and the job left behind is taken again only when its two-minute lock expires.
- Ready jobs are being taken. Only the queues this worker consumes count, so jobs of a renamed or removed queue, or of one a newer API already offers to, leave it healthy. A queue stalls when, at two readings in a row, a job has been ready for more than a minute, no job of the queue is running and none was completed, failed or scheduled for a retry in the last minute. Effect retries a failed claim inside the queue store, so a consumer that cannot claim jobs does not fail: this check is what shows it, and the worker logs `Background jobs are ready and no worker takes them`.

A single failure leaves the worker healthy: the consumer has already restarted, and replacing the container would interrupt the jobs of all the other consumers without repairing anything. A consumer that keeps failing does not recover by itself, so the container reports it.

The health check of the worker image fails when the heartbeat file is older than one minute, and `worker:status` reports its age. A handler that hangs keeps its job running and does not stop the heartbeat; the backlog shows it.

### Release report

Once the worker process has been healthy without interruption for four minutes, it also sets the Redis key `worker-release:<RELEASE_SHA>` with each heartbeat, and the key expires after one minute. The period is longer than it takes to notice a stall or a consumer that keeps failing at once; a restart or an unhealthy spell starts it again. The API answers `/api/v1/health-check/worker` from the key of its own release, and the deploy [checks the worker](deployment.md#worker-check) there. Each release has its own key, so an old and a new worker running side by side do not overwrite each other. A worker that stops, restarts or turns unhealthy before the period ends does not report at all, and one that does so later is forgotten within a minute. A consumer whose failures take minutes to show can still turn the worker unhealthy after it has reported. A report that fails is logged as `Could not report the worker release` and tried again with the next heartbeat; it does not affect the heartbeat file or the jobs.

## Running locally

With development services up and migrations applied, and `apps/worker/.env` present (copied from `apps/worker/.env.example`):

```sh
pnpm --filter @inzpro/worker dev
```

The worker waits for Redis for at most a second as it starts and then keeps connecting on its own, so every queue runs while Redis is down. A Redis outage, at start or later, leaves the worker healthy and fails only the jobs that need Redis and the [release report](#release-report). The login sessions have a PostgreSQL pool of two connections of their own, next to `DATABASE_POOL_SIZE`.

The worker checks that it can read the queue table before starting cleanup and job processing. A failed check, for example on a database that was never migrated, stops startup instead of repeatedly polling an unavailable schema. The worker logs `Worker started`; with `LOG_LEVEL=Debug` it also logs the backlog of each queue every minute. Check the queues from another terminal:

```sh
pnpm --filter @inzpro/worker worker:status
```

## Deployment

`apps/worker/Dockerfile` builds the worker image, which runs `node dist/main.js`, serves no HTTP and applies no migrations. Its health check reads the heartbeat file. The worker needs `NODE_ENV`, `LOG_LEVEL`, `DATABASE_URL`, the `REDIS_URL` and `FILE_STORAGE_*` variables of the API and the optional `DATABASE_POOL_SIZE`, `WORKER_HEARTBEAT_FILE` and `OTEL_*` variables. `worker:status` runs in the worker container as `node dist/status.js`.

## Diagnosis

Every job log line carries `app.job.queue`, `app.job.id` and `app.job.attempt`, and failures add the error. Payloads are never logged.

- **Backlog:** `worker:status` logs `Background job backlog` for each queue, with the counts of ready, scheduled (delayed, or waiting for a retry), running, completed and failed jobs and how long the longest-ready job has waited for a worker (a retry counts from the end of its delay). Every minute the worker exports the counts as the `app.background_jobs` gauge by queue and state and the wait as the `app.background_jobs.oldest_ready_age` gauge in seconds when `OTEL_METRICS_EXPORTER=otlp`, and logs them at debug level. A queue whose rows were all removed stops being reported, and its gauges read zero. The `app.background_jobs.duration` histogram records every attempt in milliseconds by queue and `app.job.outcome` (`completed`, `skipped`, `retried`, `failed`, `released`), so its counts give the number of retries and failures. The `app.background_jobs.delay` histogram records in milliseconds, by queue, how long each taken job had been ready; for a job released or abandoned by another worker this includes that attempt. A job marked as failed in the last hour is also logged once as `Background job is marked as failed`, which covers a payload that no longer decodes and a worker killed during the last attempt. A growing `ready` count or a long wait means no worker is taking jobs; a growing `failed` count means a handler keeps failing.
- **A failed job:** `worker:status` lists the latest failed jobs of all queues with their attempts and the first line of the last failure. Search the logs for the job ID for every attempt, or its trace for the spans of each attempt and of the operation that offered it.
- **A stuck job:** `running` stays above zero while no `Jobs.JobQueue.process` span ends. Stopping that worker releases the job; a killed worker's job is taken again after the lock expires. A worker killed during the last allowed attempt cannot retry it: a running worker of that queue marks the job failed with `Lock expired after final attempt` once the lock expires.
- **SQL:** `SELECT queue_name, id, state, attempts, last_failure, updated_at FROM background_jobs ORDER BY sequence DESC LIMIT 20;`. To run a failed job again after fixing its cause: `UPDATE background_jobs SET state = 'pending', attempts = 0, acquired_at = NULL, acquired_by = NULL, visible_at = localtimestamp WHERE id = '<job id>' AND queue_name = '<queue>';`.
- **Missing queue table:** `relation "background_jobs" does not exist` means the migrations have not run against this database: run `pnpm --filter @inzpro/api migrate:latest`. If `background_jobs_migrations` records completed migrations while the queue table is missing, Effect skips recreating it. A partial schema reset can leave this inconsistent state. For disposable local development data, stop the API and worker and run `pnpm --filter @inzpro/backend db:reset`. For retained data, investigate and restore the queue schema and its migration history together before restarting; do not clear migration records on a live database.
