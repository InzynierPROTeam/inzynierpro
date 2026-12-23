# Backend standards

How the backend is laid out and written. The decision and its trade-offs are in [ADR-0037](adr/0037-target-backend-architecture.md). Names, language, comments and the other rules shared by the whole repository stay in [CODING_STANDARDS.md](../CODING_STANDARDS.md). [Backend checks](backend-checks.md) lists which check enforces each rule category.

## Scope

These standards apply to rewritten code: `packages/backend`, `apps/api` and `apps/worker`. The modules not yet rewritten are listed in `legacyModules` in the [architecture policy](../packages/tools/src/oxlint/architecture-policy.ts).

A module in that list follows [Backend responsibilities](../CODING_STANDARDS.md#backend-responsibilities), [ADR-0027](adr/0027-schema-ownership-and-module-layers.md) and [ADR-0036](adr/0036-effect-service-composition.md) until it is rewritten. The boundary between the two works like this:

- A rewritten module imports a legacy one only through its `public.ts`.
- A legacy module never imports the inside of a rewritten one.
- Rewriting a module removes it from `legacyModules`. The list only shrinks.

## Workspaces

```text
apps/api/src/        main.ts server.ts layers.ts migrate.ts
apps/worker/src/     main.ts worker.ts layers.ts status.ts
packages/backend/src/
  http.ts worker.ts database.ts telemetry.ts   the only package exports
  layers.ts                                    every module and workflow layer, one list
  modules/<module>/
  workflows/<workflow>/
  database/          Transaction, CursorPagination, OffsetPagination, Table, Migrator,
                     tables/<owner>.ts, migrations/<number>_<owner>.ts, migrations/index.ts
  runtime/           http/ jobs/ worker/ storage/ email/ observability/ config/
  seed/              catalogue and demo data
  testing/           helpers shared by tests, and the E2E server
```

The applications are composition roots: they read the environment, choose adapters that differ between processes, build layers, start and stop the process. Each has its own Dockerfile. Business code, the HTTP application and the job consumers live in `packages/backend`, so API tests and the E2E server never import an application. Only `apps/api` runs migrations.

`@inzpro/backend` exports `./http`, `./worker`, `./database` and `./telemetry`, nothing else. No frontend and no `apps/e2e` depends on it, and neither application imports the other. The [architecture policy](../packages/tools/src/oxlint/architecture-policy.ts) lists what each workspace may import.

## Modules and workflows

A module owns a business area and the writes to its data.

| Module              | Owns                                                                                    | Today's modules                                                 |
| ------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `identity`          | Account, its link to Better Auth, profile name, privacy and account status.             | `identity`, `profiles`                                          |
| `staff`             | Roles, permissions, team changes and their audit, the last-admin guard.                 | `staff`                                                         |
| `qualifications`    | Paths, specializations, exam sessions and the official qualification process.           | `qualification-paths`, `exam-calendar`, `qualification-process` |
| `preparation`       | A learner's paths, goals, dates, checklist and access to learning on a path.            | `preparation`, `qualification-process`                          |
| `sources`           | Source documents, editions, units, syllabi, edition comparison, ELI import, PDFs.       | `learning-content`                                              |
| `learning-content`  | Questions, knowledge checks, revisions, references, verification and publication.       | `learning-content`                                              |
| `learning`          | What the study modes share: review scheduling, session and round rules, the daily plan. | `learning`                                                      |
| `written-study`     | Written sessions, answers, reviews, evidence, progress, coverage, notes, favourites.    | `written-study`                                                 |
| `oral-study`        | Oral sessions, self-assessment, mini-quizzes, reviews, evidence, progress.              | `oral-study`                                                    |
| `mock-exams`        | Blueprints, attempts, drafts, deadlines and scoring.                                    | `mock-exams`                                                    |
| `gamification`      | XP ledger, rewards, badges, streaks and rankings.                                       | `learning-xp`, `streak`, `rankings`                             |
| `notifications`     | The notification centre.                                                                | `notifications`                                                 |
| `submissions`       | What learners send in and its handling status.                                          | `submissions`                                                   |
| `editorial-work`    | The work item queue, assignments, history and redaction.                                | `work-items`                                                    |
| `public-profile`    | Read model of the public profile. Writes nothing.                                       | `profiles`                                                      |
| `content-catalogue` | The team's read model across content. Writes nothing.                                   | `content-catalogue`                                             |

A workflow owns a process that crosses modules and has no natural owner among them. Using several modules is not enough: submitting a written answer stays in `written-study`.

| Workflow                | Coordinates                                              | Today's modules         |
| ----------------------- | -------------------------------------------------------- | ----------------------- |
| `editorial-publishing`  | Drafts, revisions and publication with their work items. | `work-drafts`           |
| `source-editorial`      | Source changes with the editorial work they cause.       | `source-editorial`      |
| `submission-processing` | Receiving a submission and opening its work item.        | `submission-processing` |
| `material-updates`      | Material changes, their effect and the notices.          | `material-updates`      |
| `path-reset`            | Deleting a learner's private state of one path.          | `path-reset`            |
| `account-deletion`      | Deletion request, cleanup, anonymization and retention.  | `account-deletion`      |

`background-jobs` becomes `runtime/jobs`, `health` becomes `runtime/http`.

### Dependencies

- A module or workflow imports another module only through its `public.ts`, type imports included.
- The permitted edges are listed in the architecture policy and form no cycle. A new edge starts there.
- A module never imports a workflow.
- `learning-content` may use `sources`, never the reverse.
- `runtime/` and `database/` import no module and no workflow. The exceptions are the root `layers.ts`, `testing/`, and a table file, which may import its owner's `domain/`.
- A shared write between two data owners, such as deleting progress for a path reset and for account deletion, is an operation each owner exports and the workflows call.

## Inside a module

```text
written-study/
  public.ts
  layers.ts
  domain/             StudySession.ts StudySessionDecider.ts WrittenReviewPolicy.ts StudySessionErrors.ts
  application/        StartSessionCommand.ts GetSessionQuery.ts
    submit-answer/    SubmitAnswerCommand.ts and its tests
    ports/            StudySessionRepository.ts StudySessionReader.ts
  infrastructure/
    persistence/      SqlStudySessionRepository.ts StudySessionStatements.ts
  http/               SessionHandlers.ts SessionResponseMapper.ts
                      SharedResponseMapper.ts, only when other modules return its wire shapes
  jobs/
  testing/            StudySessionFixtures.ts SessionSubmission.integration.test.ts
```

Create a folder only when it has content. A workflow has the same shape.

| Place                         | Files                                                                  | May import, besides libraries and `@inzpro/domain`                                                                                                    |
| ----------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `domain/`                     | Models, `*Decider`, `*Policy`, rules, `*Errors`                        | Own `domain/`; pure values and rules from a permitted `public.ts`                                                                                     |
| `application/`                | `*Command`, `*Query`, `*Errors`, application services                  | `domain/`, ports, other modules' `public.ts`, `Transaction`, the port types below                                                                     |
| `application/ports/`          | `*Repository`, `*Reader`, `*Scheduler`, `*Queue`, `*Client`, `*Errors` | `domain/`, the errors of the contract and the port types below                                                                                        |
| `infrastructure/persistence/` | `Sql*Repository`, `Sql*Reader`, `*Statements`                          | Ports, their errors, `domain/`, `database/`, `runtime/`                                                                                               |
| `infrastructure/<concern>/`   | Other adapters, such as `jobs/*Queue`, `integrations/Http*Client`      | Ports, their errors, `domain/`, `runtime/`                                                                                                            |
| `http/`                       | `*Handlers`, `*ResponseMapper`                                         | `application/` without ports but `*Reader`, `domain/`, `runtime/http`, `@inzpro/api-contracts`, the page types, any permitted `Shared*ResponseMapper` |
| `http/Shared*ResponseMapper`  | Shared wire shapes                                                     | Own `domain/`, `@inzpro/api-contracts`, `runtime/storage`                                                                                             |
| `jobs/`                       | `*Handler`                                                             | `application/` without ports, `domain/`, `runtime/jobs`                                                                                               |
| `testing/`                    | Fixtures, doubles, their contracts and scenario tests                  | What it tests                                                                                                                                         |

The port types are `InfrastructureError` and the page types: what `database/CursorPagination.ts` and `database/OffsetPagination.ts` export for pages, such as `CursorPage` and `mapCursorPage`. A handler maps a page with them. `domain/` imports nothing from `database/` or `runtime/`. `layers.ts` wires the module's adapters, services and handlers, so it may import every folder of its own module.

Every file has a role. A file that matches none is an error; a new kind of file starts with its entry in the lint policy.

### public.ts

The whole public surface of a module, as named re-exports. It is the one place besides the package entries where re-exporting is allowed, and `export *` is not.

```ts
export { PreparationAccess } from './application/PreparationAccess.js'
export { PreparationAccessDenied } from './application/PreparationErrors.js'
export type { PreparationContext } from './domain/PreparationContext.js'
```

Export business capabilities (`PreparationAccess`, `StaffAccess`, `LearningRewards`), never one service with everything. A public service hides its dependencies in its layer, declares its errors, and runs inside the caller's transaction. Nothing from `infrastructure/`, `http/` or `jobs/` is exported, and no repository, reader or statements. An error another module or an HTTP handler must handle lives in `domain/` or `application/`, not in `ports/`.

`http/` is private except its [shared response mappers](#shared-response-mappers). The owner of an endpoint maps its response; a larger shape that several endpoints share is a read model exported by its owner through `public.ts`.

### Shared response mappers

A contract shape that other modules return inside their own responses, such as resolved rich content or a question's source reference, has one mapper in its owner's `http/SharedResponseMapper.ts`; a module that needs several names each `Shared<Topic>ResponseMapper.ts`. It only converts domain values to `@inzpro/api-contracts` types, declares the type it returns and holds no decision. It is the one kind of file that the `http/` of another module, one that may depend on the owner, can import from the owner's `http/`. `application/` never sees a wire shape and `public.ts` does not export it. A shape only its own endpoints return stays in an ordinary mapper.

### layers.ts

Wires the module's adapters, services, HTTP handlers and job handlers, and nothing else. The root `packages/backend/src/layers.ts` lists every module, and the applications supply what differs per process. Where a module's service needs another module's public service, the root provides it in place, `Notifications.services.pipe(Layer.provide(Identity.services))`: layers are memoized, so nothing is built twice, and the ports stay open for `adapters`. Capture long-lived dependencies when a layer is built; read the actor, the time and the transaction during the operation. Prefer `Layer.provide`, and use `Layer.provideMerge` only when the dependency must stay available. A Layer is declared only in an adapter, a service or `layers.ts`.

## Naming

- Files are PascalCase and say their role: `SubmitAnswerCommand.ts`, `SqlStudySessionRepository.ts`. Directories are kebab-case. No dot suffixes such as `.command.ts`.
- Lowercase exceptions: `main`, `server`, `worker`, `status`, `env`, `migrate`, `layers`, `public`, the package entries, tables, migrations and tool configuration.
- A test is `X.test.ts` or `X.integration.test.ts` beside `X.ts`. A scenario over several files lives in `testing/`.

| File        | Exports                     |
| ----------- | --------------------------- |
| Command     | `execute`                   |
| Query       | `execute`                   |
| Decider     | `decide`, `evolve`          |
| Policy      | Names of the business rules |
| Job handler | `handle`                    |
| Adapter     | `layer`                     |
| Handlers    | `layer`                     |
| Mapper      | `toResponse`                |

- Import a module of operations as a namespace with the file's name (`import * as SubmitAnswerCommand from './SubmitAnswerCommand.js'`). Import services, schemas, errors and constants by name.
- Imports are relative inside a module and use `~backend/` between modules: `~backend/modules/preparation/public.js`. Between workspaces, use package exports.
- A variable holding a service has the service's full name: `const studySessionRepository = yield* StudySessionRepository`, `const transaction = yield* Transaction`. Never `repository` or `tx`.
- A span is named after the file and function: `SubmitAnswerCommand.execute`.

## Effect

- A named operation is `Effect.fn`; an internal helper that needs no span is `Effect.fnUntraced`. Use `Effect.gen` for several steps and `pipe` for short transformations.
- A dependency is a `Context.Service` provided by a `Layer`. A plain function that needs neither injection nor hidden dependencies stays a plain function.
- `Effect.run*` and `ManagedRuntime` appear only in `main.ts`, `runtime/`, `testing/` and the Better Auth bridge. Domain and application code has no `async`, `await` or `new Promise`.
- Expected failures are in the error channel: no `throw`, `Effect.die` or `orDie` in a module or workflow, no `Option.getOrThrow`, no non-null assertion. Never drop an error with `Effect.ignore` or a catch-all.
- Fibers are forked only in `runtime/`, `jobs/` and the root `layers.ts`, which starts the worker's consumers.
- Configuration is read with `Config`, secrets as `Redacted`. Only the applications load environment files; the backend never reads `process.env`.

## Domain

Domain code is pure: no SQL, HTTP, queue, configuration, service, clock or randomness. Time, identifiers and drawn values arrive as arguments.

Model states with Schema and derive types from it: `Schema.Struct`, `Schema.TaggedUnion` for variants, branded identifiers from `@inzpro/domain`, `Option` for absence, `DateTime.Utc` and `Duration` for time. [ADR-0027](adr/0027-schema-ownership-and-module-layers.md) says where vocabulary, DTOs, models and rows live, and [ADR-0014](adr/0014-shared-http-contracts-and-client.md#dates) how dates cross boundaries. Decode data once, where it enters: HTTP, database, queue, external service, configuration.

### Policies and Deciders

A rule is a function in `domain/`: synchronous for a calculation, an `Effect` when it can fail for a business reason. There is no own `Result` type.

A Decider is for a model with a complex lifecycle: study sessions, mock exam attempts, work items and the editorial workflow. Marking a notification read or changing a setting does not get one. `decide` turns the current state and a command into events or a domain error; `evolve` applies one event. Events are values between the two. There is no event store; a history the product needs, such as learning evidence or the XP ledger, is that module's own table.

```ts
export const decide = Effect.fn('StudySessionDecider.decide')(function* (
  session: Session,
  command: SessionCommand,
) {
  if (session._tag === 'Finished') {
    return yield* new SessionAlreadyFinished({ sessionId: session.id })
  }

  return [SessionEvent.cases.SessionFinished.make({ finishedAt: command.finishedAt })]
})

export const evolve = (session: Session, event: SessionEvent): Session =>
  Session.cases.Finished.make({ id: session.id, finishedAt: event.finishedAt })
```

## Application

A command owns one intent: access checks, the transaction, lock order, domain decisions and writes. A query owns one read that does something: it checks access, composes reads or computes. A read that needs none of that, such as listing the actor's own notifications, needs no query: the handler calls the reader port itself. Never write a query that only forwards to a reader. Repositories, schedulers and queues are out of a handler's reach. A job calls a command, a query or an application service.

```ts
type Input = {
  readonly actorId: UserId
  readonly sessionId: StudySessionId
}

export const execute = Effect.fn('FinishSessionCommand.execute')(function* (input: Input) {
  const studySessionRepository = yield* StudySessionRepository
  const transaction = yield* Transaction
  const finishedAt = yield* DateTime.now

  return yield* transaction.run(
    Effect.gen(function* () {
      const found = yield* studySessionRepository.findForUpdate(input.actorId, input.sessionId)

      if (Option.isNone(found)) {
        return yield* new SessionNotFound()
      }

      const session = found.value
      const events = yield* StudySessionDecider.decide(
        session,
        SessionCommand.cases.Finish.make({ finishedAt }),
      )
      const finished = events.reduce(StudySessionDecider.evolve, session)

      yield* studySessionRepository.save(finished)

      return finished
    }),
  )
})
```

- A command never calls another command. Writes several commands share are plain functions in `application/`, which run inside the caller's transaction and never open their own. They become a `Context.Service` named after what it does, with a `static readonly layer`, only when `public.ts` exports them to other modules.
- A change that must survive a later refusal commits in a transaction of its own, before the operation that may refuse: an exam that ran out of time stays finished when the next one cannot start. A shared function that has to commit that way takes the command's `Transaction` service as an argument, because only a command obtains it.
- A command does not build the response. It returns what it decided or the identifier of what it created, and the handler reads the view after the commit.
- A query is read-only through all its dependencies: no repository, no `Transaction`, no write.
- A single obvious argument is passed directly, several as one `Input` object. `actorId` comes from the session; a `targetUserId` in a URL is data, never the actor.
- A check of a permission that can be revoked concurrently belongs in the transaction of the write it guards.
- A worker or seed operation has its own command. There is no flag that skips authorization. A seed command that checks no permission is named `Seed*Command`, stays out of `public.ts` and the application's services, and only `seed/` and tests may import it.
- Repeating an operation is safe through business keys, versions and conditional writes, not a client idempotency key. The same intent returns the stored result without a second effect; a conflicting one is a business error.

### Staff authorisation

Every admin operation asks the public surface of `staff`. A read calls `StaffAccess.require` with the actor and the permission it needs. A change wraps its work in `StaffChanges.perform` inside its own transaction: it takes the access lock, so revoked access cannot be used by a request already waiting, checks the permission, runs the operation and records the activity. The `staff` module is the example to copy, including for a list paged by offset: [the query](../packages/backend/src/modules/staff/application/ListTeamQuery.ts), [its reader](../packages/backend/src/modules/staff/infrastructure/persistence/SqlTeamReader.ts) and [the handlers](../packages/backend/src/modules/staff/http/StaffHandlers.ts).

### Ports

A port is a `Context.Service` in `application/ports/`, described by what the application needs, not by the technology. Identify it as `backend/<module>/<Name>`.

```ts
export class StudySessionRepository extends Context.Service<
  StudySessionRepository,
  {
    readonly findForUpdate: (
      actorId: UserId,
      sessionId: StudySessionId,
    ) => Effect.Effect<Option.Option<Session>, InfrastructureError>
    readonly save: (session: Session) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/written-study/StudySessionRepository') {}
```

A repository serves commands: locking reads and writes. A reader serves reads: projections, joins, aggregates and pages, without writes or locks. A statement that locks is named `lock…`. Split them by business responsibility, not one per module or per method. A scheduler asks for work to happen later.

A client is an external service the application calls, such as [ELI](../packages/backend/src/modules/sources/application/ports/EliClient.ts). Its [adapter](../packages/backend/src/modules/sources/infrastructure/integrations/HttpEliClient.ts) in `infrastructure/integrations/` decodes every response by Schema, gives each attempt a timeout, repeats only a failure that can pass on its own and only a fixed number of times, limits what it reads, follows a redirect only within the service's origin, and keeps secrets and payloads out of its errors.

A reader reaches no SQL that writes. A statements file that reads for a reader contains no `INSERT`, `UPDATE`, `DELETE`, `MERGE` or `TRUNCATE`, and neither does anything it imports, so writes live in their own file: `<Topic>ReadStatements.ts` and `<Topic>WriteStatements.ts`. A repository may use both. A row lock is not a write, but it is the repository's.

## Persistence

`Sql*` adapters and `*Statements` are the only places with SQL. Queries are written as in [SQL](../CODING_STANDARDS.md#sql), with these names: statements in `<Topic>Statements.ts`, table definitions in `database/tables/<owner>.ts` ([ADR-0035](adr/0035-sql-through-typed-table-definitions.md)), pagination from `database/CursorPagination.ts` and `database/OffsetPagination.ts`. Pagination behaviour is in [ADR-0014](adr/0014-shared-http-contracts-and-client.md#paginated-collections).

An adapter persists what it is given: it chooses no status or kind, applies no domain rule, raises no business decision of its own and opens no transaction. It translates storage results into the port's errors.

```ts
save: Effect.fn('SqlStudySessionRepository.save')(function* (session) {
  yield* statements.save(session)
}, InfrastructureError.wrap('StudySessionRepository')),
```

- Every table has one owner file, and a module imports only its own. A read model that joins another owner's tables is listed in the lint policy with its reason. Writes to another owner's data go through its public operations. The exception is a column listed in `crossOwnerWrites`, with its writer and reason: `staff` changes `users.role` ([ADR-0028](adr/0028-admin-application-roles-and-staff-permissions.md)).
- A new table with learner data is classified for account deletion and path reset ([ADR-0023](adr/0023-account-deletion-and-retention.md)); a test fails for an unclassified one.
- Migrations are one set ordered by owner, `migrations/<number>_<owner>.ts`, statically imported by `migrations/index.ts`. A number is used once. Until the refactor is merged a module edits its own migration and local databases are recreated with `pnpm db:reset`; after that, numbers only grow and merged files do not change.
- Queue tables belong to Effect ([background-jobs.md](background-jobs.md#the-job-table-belongs-to-effect)).

## Transactions and concurrency

`Transaction.run` from `database/Transaction.ts` runs an operation atomically, across modules when needed. A business failure rolls back and reaches the caller unchanged; a failure of the database itself is an `InfrastructureError`. A nested `run` is a savepoint.

A single atomic statement needs no transaction. A row lock that only serializes writers is `FOR NO KEY UPDATE`: `FOR UPDATE` also blocks every insert that references the row. Do not call an external service or file storage while holding one. Choose row locks, expected versions, unique constraints or conditional updates per case. Operations that lock the same resources take them in one documented order ([lock order](architecture.md#api-modules)).

## Errors

Every error is a `Schema.TaggedError`.

| Kind                 | Declared in                      | Example                   |
| -------------------- | -------------------------------- | ------------------------- |
| Business rule        | `domain/*Errors.ts`              | `SessionAlreadyFinished`  |
| Use case             | `application/*Errors.ts`         | `PreparationAccessDenied` |
| Infrastructure       | `runtime/InfrastructureError.ts` | `InfrastructureError`     |
| Transport (contract) | `@inzpro/api-contracts`          | `StudySessionNotFound`    |

**Where an error lives.** `domain/` holds what the model's own rules refuse, such as a transition the state does not allow. `application/` holds what a use case refuses, such as something the actor cannot find or may not use. A port reports absence as an `Option`, and the use case raises its error.

**Infrastructure.** An adapter turns every failure the application cannot react to into the one `InfrastructureError`, which carries the `service` and the private `cause`. `InfrastructureError.wrap('Name')` maps the storage errors (SQL, row decoding, a missing row, the queue store, a failed foreign call) and lets business errors and `InvalidCursor` pass. A port declares its own error only when a caller reacts to it differently, such as an unreachable external source or a missing file.

**At the HTTP boundary** one middleware logs an `InfrastructureError` once, with cause, service and endpoint, tags the span and answers 500. The handler neither names nor logs it, and it never reaches the contract. The contract declares 500 once for the whole API, so endpoints do not list it. In a job the same error is an ordinary failure and the queue retries. Defects and interruption stay distinct from expected errors.

**Contract errors** carry their `type` (snake_case) and English `message`, so a handler writes `new StudySessionNotFound()`. Clients choose what to show by `_tag`.

```ts
export class StudySessionNotFound extends Schema.TaggedError<StudySessionNotFound>()(
  'StudySessionNotFound',
  contractError('study_session_not_found', 'This study session does not exist.'),
  { httpApiStatus: 404 },
) {}
```

`contractError` gives both fields a constructor default only: decoding still requires them.

## HTTP

A `*Handlers` file implements one contract group on `ServerApi`, the contract plus the server's boundary. A handler takes the actor from `CurrentUser`, calls one operation (a command, a query, an application service or a reader), maps each business error to a contract error and shapes the response. It holds no business logic.

A handler whose command does not return the view reads it afterwards, in a later step of the same `Effect.gen`. A GET handler may also run a command before its query when the read has to show the effect of time, such as finishing an exam whose deadline passed before returning it. The command owns that write and the query stays read-only.

```ts
export const layer = HttpApiBuilder.group(ServerApi, 'Sessions', handlers =>
  handlers.handle('FinishSession', ({ params }) =>
    CurrentUser.pipe(
      Effect.flatMap(user =>
        FinishSessionCommand.execute({ actorId: user.id, sessionId: params.sessionId }),
      ),
      Effect.map(SessionResponseMapper.toResponse),
      Effect.catchTags({
        SessionNotFound: () => Effect.fail(new StudySessionNotFound()),
        SessionAlreadyFinished: () => Effect.fail(new StudySessionAlreadyFinished()),
      }),
    ),
  ),
)
```

Every endpoint except the health check declares one rate limit in its contract, and a test fails for one without it ([ADR-0026](adr/0026-api-rate-limiting.md)). A daily quota is different: the handler consumes it after decoding. Endpoint middleware goes before `Authentication`, which has to wrap an account limit:

```ts
HttpApiEndpoint.post('FinishSession', '/sessions/:sessionId/finish', { ... })
  .middleware(AccountWriteLimit)
  .middleware(Authentication)
```

A request body is limited to 2 MiB, and a larger one is answered with 413 `PayloadTooLarge`. A route that hands the request to a library's own handler uses `fromBoundedWebHandler`, or the library reads the body past the limit.

An unmapped business error does not compile. Write each endpoint's mappings out in its handler. Contracts stay organized by product feature in `api-contracts`, which keeps its own file layout; they need not mirror the modules.

## Jobs and the worker

The queue mechanics, retries and diagnosis are in [background-jobs.md](background-jobs.md). A job in a rewritten module has three parts:

| File                                            | Role                                                                     |
| ----------------------------------------------- | ------------------------------------------------------------------------ |
| `application/ports/AttemptDeadlineScheduler.ts` | What the application needs done later.                                   |
| `infrastructure/jobs/AttemptDeadlineQueue.ts`   | Payload Schema and the offer to the queue.                               |
| `jobs/AttemptDeadlineHandler.ts`                | `handle`: takes the decoded payload and calls one application operation. |

`runtime/jobs` and `runtime/worker` run and [supervise](background-jobs.md#supervision-and-health) the consumers; `apps/worker` composes them.

- A command offers a job inside its transaction, so the job exists only if the change commits.
- Delivery is at least once: a handler checks the current state and repeats no business effect. A job that is out of date succeeds without effect and returns `jobSkipped`, so it can be told from a completed one.
- A payload holds identifiers and versions, no secrets or private content. The handler loads current data.
- One level owns retries of a job: the queue. Do not add a retry around it. A client adapter repeats its own request.
- Calendar work is planned as a local time in Europe/Warsaw.

## File storage

`runtime/storage` owns stored and pending files, the storage adapter, the upload lifecycle and the purge of abandoned uploads. It knows no permission and keeps no activity record: the module that owns the content has the command, checks the permission through `staff` and calls storage. An object is written before the transaction, under a new key recorded as pending first; the transaction only records the stored file and removes the pending row. The [upload of a source PDF](../packages/backend/src/modules/sources/application/ConfirmSourcePdfCommand.ts) is the example to copy.

## Logs and telemetry

[ADR-0022](adr/0022-diagnostics-and-telemetry.md) and the log level rules in [Backend responsibilities](../CODING_STANDARDS.md#backend-responsibilities) apply to all backend code. An error is logged once, where it is finally handled. A log call takes identifiers, never a whole request, payload or e-mail address.

## Tests

Backend tests use `@effect/vitest`. [ADR-0015](adr/0015-monorepo-structure-toolchain-and-verification.md#local-services-and-tests) covers the test services.

| Project       | Files                   | Environment                                |
| ------------- | ----------------------- | ------------------------------------------ |
| `unit`        | `*.test.ts`             | None: passes without Docker or env files.  |
| `integration` | `*.integration.test.ts` | Real PostgreSQL, Redis and object storage. |

Until their modules are rewritten, the old HTTP tests run as a third project, `legacy`, over the tests of legacy modules and `testing/legacy/`. `apps/worker` has one start-up test, which runs the complete worker on a database of its own, so it takes no other test's jobs.

`pnpm test:unit`, `pnpm test:integration` and `pnpm test:legacy` run one kind each across the repository. `pnpm test:coverage` measures the first two and leaves legacy modules out.

Every file with logic has its own test beside it, and scenario tests over several files come on top. `notifications` and `mock-exams` are the examples to copy; the paths below are inside `modules/mock-exams` unless they name another folder.

| File                             | Its test                                                                                                       | Example                                                                                                                                        |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Decider, policy, rule            | `X.test.ts`: a table of cases, `it.prop` over the domain Schemas and a golden test of an algorithm             | `domain/ExamDrawPolicy.test.ts` (golden draw and properties), `domain/MockExamAttemptDecider.test.ts`                                          |
| Command, query, service          | `X.test.ts` with layers for what it reaches: `Layer.mock`, or an in-memory port if it needs state              | `application/StartAttemptCommand.test.ts`, `application/AttemptFinalization.test.ts`, `notifications/application/NotificationDelivery.test.ts` |
| Its transactions and concurrency | A database scenario as well, in `testing/`                                                                     | `testing/AttemptClock.integration.test.ts`                                                                                                     |
| `Sql*Repository`, `Sql*Reader`   | `X.integration.test.ts` against the database, which also covers its `*Statements`                              | `infrastructure/persistence/SqlMockExamAttemptReader.integration.test.ts`                                                                      |
| `*Handlers`                      | `X.integration.test.ts` over HTTP, for what no scenario reaches: authentication, permissions, missing, invalid | `http/MockExamHandlers.integration.test.ts`                                                                                                    |
| Job handler, queue               | A test of what it does and of a redelivered job                                                                | `jobs/AttemptDeadlineHandler.test.ts`, `infrastructure/jobs/AttemptDeadlineQueue.integration.test.ts`                                          |
| Client adapter                   | `X.integration.test.ts` against a local fake server, never the real service                                    | `sources/infrastructure/integrations/HttpEliClient.integration.test.ts`                                                                        |
| Response mapper                  | `X.test.ts`: every shape, checked against the contract Schema                                                  | `http/MockExamResponseMapper.test.ts`                                                                                                          |
| `runtime/`, `database/`          | `X.test.ts`, or `X.integration.test.ts` where it needs a service                                               | `runtime/worker/BacklogWatch.test.ts`, `runtime/storage/StoredFiles.integration.test.ts`                                                       |

A test says something no other test of the module says. Scenarios call over HTTP, so they already prove what an endpoint answers in the states they set up; a handler test keeps only what they do not reach and does not repeat them. A use case test does not repeat the rules of its policy.

### Doubles

A double may not claim more than the database does. An in-memory port is `testing/InMemory<Port>.ts`, its contract is `testing/<Port>Contract.ts`, and both `testing/InMemory<Port>.test.ts` and `infrastructure/persistence/Sql<Port>.integration.test.ts` run that contract. See `testing/MockExamAttemptRepositoryContract.ts`. A double holds only what its contract asks of it, and dies rather than keep a state the database would not keep. A double that has to answer later calls with what earlier ones wrote is such a port, unless one call only flips a single value. `Layer.mock` is for fixed answers, a note in a journal or such a flip; it dies on any other call of the port.

### test-files

The `test-files` repository test of `@inzpro/tools` ([source](../packages/tools/src/repository/test-files.ts)) fails when a file of `packages/backend`, `apps/api` or `apps/worker` has a function or a branch and lacks the test above, or when an in-memory port does not share its contract with its SQL adapter. A `*Statements.ts` file counts as tested when an adapter beside it that imports it, directly or through other statements, has an integration test.

Exempt are:

- a file with no function and no branch, such as a port, a model, an error, a constant or a table;
- composition, as long as it does not branch: a module's or workflow's `layers.ts` and `public.ts`; `layers.ts`, `http.ts`, `worker.ts`, `database.ts` and `telemetry.ts` of the backend; `runtime/email/PrintSignInCode.ts`; and `layers.ts`, `main.ts`, `migrate.ts`, `server.ts`, `status.ts` and `worker.ts` of the applications;
- `database/migrations/`, `seed/`, `testing/` and a module's `testing/`, except its `InMemory*` ports;
- the modules still in `legacyModules`, until they are rewritten.

The list of composition files is in the test. A file gets on it only if it wires layers and starts processes and nothing else.

- A scenario test of a module sits in its `testing/` and reaches other modules only through `public.ts` and `layers.ts`. A fixture that needs the inside of another module goes in `src/testing/`.
- `testing/OnTestDatabase.ts` gives a service test the module's layers over the worker's database.
- A test of concurrent writes on the same rows uses `overlap` from `testing/Overlap.ts`, which holds the first transaction open until the database reports the others blocked; `waiters` says how many.
- `it.effect` runs on `TestClock`. Integration tests use the shared API of `testing/SharedApi.ts`, `integration(name, ...)`, which keeps the real clock for sleeps, pools and polling. Each Vitest worker builds it once, over its own copy of the seeded database, its own Redis database and its own bucket.
- `testing/BusinessClock.ts` sets the business time, which starts at the date of the seeded catalogue; `testing/TestMailbox.ts` reads the sign-in code of an address and can fail the next e-mail; `testing/TestVisitor.ts` signs a new visitor in and returns a typed client. The clock and the mailbox are reset before each test.
- Replace a dependency with a layer. No `vi.mock`, `vi.spyOn`, stubbed globals or environment, or fake timers.
- Each test creates its own accounts and data. No `TRUNCATE`, no unfiltered `DELETE`, no dependence on order.
- Synchronize concurrent operations with `Deferred`, never with sleeps.
- Every test asserts. No `.only`; a `.skip` names its issue.
