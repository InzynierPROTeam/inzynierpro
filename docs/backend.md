# Backend standards

How the backend is laid out and written. The decision and its trade-offs are in [ADR-0037](adr/0037-target-backend-architecture.md). Names, language, comments and the other rules shared by the whole repository stay in [CODING_STANDARDS.md](../CODING_STANDARDS.md). [Backend checks](backend-checks.md) lists which check enforces each rule category.

## Scope

These standards apply to `packages/backend`, `apps/api` and `apps/worker`.

## Reference implementations

The code to copy for each pattern. There are no example modules: every row is production code with its test.

| Pattern                                                               | Code                                                                                                                                                                                                                                                       | Test                                                                                                                                                                                                                                                                                                                                                                                                          |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Module layout and `public.ts`                                         | [staff/public.ts](../packages/backend/src/modules/staff/public.ts)                                                                                                                                                                                         | [backend-layout.test.ts](../packages/tools/src/repository/backend-layout.test.ts)                                                                                                                                                                                                                                                                                                                             |
| Simple command, idempotent by the database                            | [MarkNotificationReadCommand.ts](../packages/backend/src/modules/notifications/application/MarkNotificationReadCommand.ts)                                                                                                                                 | [MarkNotificationReadCommand.test.ts](../packages/backend/src/modules/notifications/application/MarkNotificationReadCommand.test.ts), [SqlNotificationRepository.integration.test.ts](../packages/backend/src/modules/notifications/infrastructure/persistence/SqlNotificationRepository.integration.test.ts)                                                                                                 |
| Command with row locks, versions and a commit that outlives a refusal | [SaveAttemptDraftCommand.ts](../packages/backend/src/modules/mock-exams/application/SaveAttemptDraftCommand.ts)                                                                                                                                            | [SaveAttemptDraftCommand.test.ts](../packages/backend/src/modules/mock-exams/application/SaveAttemptDraftCommand.test.ts), [AttemptDraft.integration.test.ts](../packages/backend/src/modules/mock-exams/testing/AttemptDraft.integration.test.ts)                                                                                                                                                            |
| Command with a Decider                                                | [SubmitAnswerCommand.ts](../packages/backend/src/modules/written-study/application/session/SubmitAnswerCommand.ts)                                                                                                                                         | [SubmitAnswerCommand.test.ts](../packages/backend/src/modules/written-study/application/session/SubmitAnswerCommand.test.ts), [StudySessions.integration.test.ts](../packages/backend/src/modules/written-study/testing/StudySessions.integration.test.ts)                                                                                                                                                    |
| Decider                                                               | [WrittenStudySessionDecider.ts](../packages/backend/src/modules/written-study/domain/session/WrittenStudySessionDecider.ts)                                                                                                                                | [WrittenStudySessionDecider.test.ts](../packages/backend/src/modules/written-study/domain/session/WrittenStudySessionDecider.test.ts)                                                                                                                                                                                                                                                                         |
| Policy with a golden test                                             | [ExamRewardPolicy.ts](../packages/backend/src/modules/mock-exams/domain/ExamRewardPolicy.ts)                                                                                                                                                               | [ExamRewardPolicy.test.ts](../packages/backend/src/modules/mock-exams/domain/ExamRewardPolicy.test.ts)                                                                                                                                                                                                                                                                                                        |
| Simple reader                                                         | [SqlNotificationReader.ts](../packages/backend/src/modules/notifications/infrastructure/persistence/SqlNotificationReader.ts)                                                                                                                              | [SqlNotificationReader.integration.test.ts](../packages/backend/src/modules/notifications/infrastructure/persistence/SqlNotificationReader.integration.test.ts)                                                                                                                                                                                                                                               |
| Query with an access check                                            | [GetSessionQuery.ts](../packages/backend/src/modules/written-study/application/session/GetSessionQuery.ts)                                                                                                                                                 | [GetSessionQuery.test.ts](../packages/backend/src/modules/written-study/application/session/GetSessionQuery.test.ts)                                                                                                                                                                                                                                                                                          |
| Query composing several reads                                         | [GetAttemptReviewQuery.ts](../packages/backend/src/modules/mock-exams/application/GetAttemptReviewQuery.ts)                                                                                                                                                | [GetAttemptReviewQuery.test.ts](../packages/backend/src/modules/mock-exams/application/GetAttemptReviewQuery.test.ts)                                                                                                                                                                                                                                                                                         |
| Public service of a module                                            | [StaffAccess.ts](../packages/backend/src/modules/staff/application/StaffAccess.ts)                                                                                                                                                                         | [StaffAccess.test.ts](../packages/backend/src/modules/staff/application/StaffAccess.test.ts)                                                                                                                                                                                                                                                                                                                  |
| Application service                                                   | [NotificationDelivery.ts](../packages/backend/src/modules/notifications/application/NotificationDelivery.ts)                                                                                                                                               | [NotificationDelivery.test.ts](../packages/backend/src/modules/notifications/application/NotificationDelivery.test.ts), [NotificationDelivery.integration.test.ts](../packages/backend/src/modules/notifications/application/NotificationDelivery.integration.test.ts)                                                                                                                                        |
| Port, in-memory double and shared contract                            | [MockExamAttemptRepository.ts](../packages/backend/src/modules/mock-exams/application/ports/MockExamAttemptRepository.ts), [InMemoryMockExamAttemptRepository.ts](../packages/backend/src/modules/mock-exams/testing/InMemoryMockExamAttemptRepository.ts) | [MockExamAttemptRepositoryContract.ts](../packages/backend/src/modules/mock-exams/testing/MockExamAttemptRepositoryContract.ts) run by [the double](../packages/backend/src/modules/mock-exams/testing/InMemoryMockExamAttemptRepository.test.ts) and [the SQL adapter](../packages/backend/src/modules/mock-exams/infrastructure/persistence/SqlMockExamAttemptRepository.integration.test.ts)               |
| Projection rebuilt by replay                                          | [WrittenReviewPolicy.ts](../packages/backend/src/modules/written-study/domain/WrittenReviewPolicy.ts) (`replayReviews`)                                                                                                                                    | [WrittenReviewPolicy.test.ts](../packages/backend/src/modules/written-study/domain/WrittenReviewPolicy.test.ts), [Reviews.integration.test.ts](../packages/backend/src/modules/written-study/testing/Reviews.integration.test.ts)                                                                                                                                                                             |
| Test with `TestClock`                                                 | [MarkNotificationReadCommand.ts](../packages/backend/src/modules/notifications/application/MarkNotificationReadCommand.ts)                                                                                                                                 | [MarkNotificationReadCommand.test.ts](../packages/backend/src/modules/notifications/application/MarkNotificationReadCommand.test.ts)                                                                                                                                                                                                                                                                          |
| Concurrent writes                                                     | [StaffChanges.ts](../packages/backend/src/modules/staff/application/StaffChanges.ts)                                                                                                                                                                       | [TeamAccessConcurrency.integration.test.ts](../packages/backend/src/modules/staff/testing/TeamAccessConcurrency.integration.test.ts) with [Overlap.ts](../packages/backend/src/testing/Overlap.ts)                                                                                                                                                                                                            |
| Admin authorisation                                                   | [StaffChanges.ts](../packages/backend/src/modules/staff/application/StaffChanges.ts), [StaffAccess.ts](../packages/backend/src/modules/staff/application/StaffAccess.ts)                                                                                   | [StaffChanges.test.ts](../packages/backend/src/modules/staff/application/StaffChanges.test.ts), [StaffHandlers.integration.test.ts](../packages/backend/src/modules/staff/http/StaffHandlers.integration.test.ts)                                                                                                                                                                                             |
| Offset pagination                                                     | [ListTeamQuery.ts](../packages/backend/src/modules/staff/application/ListTeamQuery.ts), [SqlTeamReader.ts](../packages/backend/src/modules/staff/infrastructure/persistence/SqlTeamReader.ts)                                                              | [SqlTeamReader.integration.test.ts](../packages/backend/src/modules/staff/infrastructure/persistence/SqlTeamReader.integration.test.ts)                                                                                                                                                                                                                                                                       |
| File upload guarded by a permission                                   | [RequestSourcePdfCommand.ts](../packages/backend/src/modules/sources/application/RequestSourcePdfCommand.ts), [ConfirmSourcePdfCommand.ts](../packages/backend/src/modules/sources/application/ConfirmSourcePdfCommand.ts)                                 | [ConfirmSourcePdfCommand.test.ts](../packages/backend/src/modules/sources/application/ConfirmSourcePdfCommand.test.ts), [SourcePdfUpload.integration.test.ts](../packages/backend/src/modules/sources/testing/SourcePdfUpload.integration.test.ts)                                                                                                                                                            |
| External integration                                                  | [HttpEliClient.ts](../packages/backend/src/modules/sources/infrastructure/integrations/HttpEliClient.ts)                                                                                                                                                   | [HttpEliClient.integration.test.ts](../packages/backend/src/modules/sources/infrastructure/integrations/HttpEliClient.integration.test.ts)                                                                                                                                                                                                                                                                    |
| Daily limit of rewards                                                | [ExamRewardPolicy.ts](../packages/backend/src/modules/mock-exams/domain/ExamRewardPolicy.ts), applied in [AttemptFinalization.ts](../packages/backend/src/modules/mock-exams/application/AttemptFinalization.ts)                                           | [ExamRewardPolicy.test.ts](../packages/backend/src/modules/mock-exams/domain/ExamRewardPolicy.test.ts), [AttemptFinalization.test.ts](../packages/backend/src/modules/mock-exams/application/AttemptFinalization.test.ts)                                                                                                                                                                                     |
| HTTP handler and error mapping                                        | [NotificationHandlers.ts](../packages/backend/src/modules/notifications/http/NotificationHandlers.ts)                                                                                                                                                      | [NotificationHandlers.integration.test.ts](../packages/backend/src/modules/notifications/http/NotificationHandlers.integration.test.ts)                                                                                                                                                                                                                                                                       |
| Response mapper                                                       | [MockExamResponseMapper.ts](../packages/backend/src/modules/mock-exams/http/MockExamResponseMapper.ts)                                                                                                                                                     | [MockExamResponseMapper.test.ts](../packages/backend/src/modules/mock-exams/http/MockExamResponseMapper.test.ts)                                                                                                                                                                                                                                                                                              |
| Shared response mapper                                                | [SharedDailyPlanResponseMapper.ts](../packages/backend/src/modules/learning/http/SharedDailyPlanResponseMapper.ts)                                                                                                                                         | [SharedDailyPlanResponseMapper.test.ts](../packages/backend/src/modules/learning/http/SharedDailyPlanResponseMapper.test.ts)                                                                                                                                                                                                                                                                                  |
| Transactional enqueue                                                 | [DeleteAccountCommand.ts](../packages/backend/src/workflows/account-deletion/application/DeleteAccountCommand.ts), [AccountCleanupQueue.ts](../packages/backend/src/workflows/account-deletion/infrastructure/jobs/AccountCleanupQueue.ts)                 | [DeleteAccountCommand.test.ts](../packages/backend/src/workflows/account-deletion/application/DeleteAccountCommand.test.ts), [AttemptClock.integration.test.ts](../packages/backend/src/modules/mock-exams/testing/AttemptClock.integration.test.ts)                                                                                                                                                          |
| Background job                                                        | [AttemptDeadlineHandler.ts](../packages/backend/src/modules/mock-exams/jobs/AttemptDeadlineHandler.ts), [AttemptDeadlineQueue.ts](../packages/backend/src/modules/mock-exams/infrastructure/jobs/AttemptDeadlineQueue.ts)                                  | [AttemptDeadlineHandler.test.ts](../packages/backend/src/modules/mock-exams/jobs/AttemptDeadlineHandler.test.ts), [AttemptDeadlineQueue.integration.test.ts](../packages/backend/src/modules/mock-exams/infrastructure/jobs/AttemptDeadlineQueue.integration.test.ts)                                                                                                                                         |
| Workflow across modules                                               | [account-deletion/CleanUpAccountCommand.ts](../packages/backend/src/workflows/account-deletion/application/CleanUpAccountCommand.ts)                                                                                                                       | [CleanUpAccountCommand.test.ts](../packages/backend/src/workflows/account-deletion/application/CleanUpAccountCommand.test.ts), [AccountDeletion.integration.test.ts](../packages/backend/src/workflows/account-deletion/testing/AccountDeletion.integration.test.ts), [AccountInventory.integration.test.ts](../packages/backend/src/workflows/account-deletion/testing/AccountInventory.integration.test.ts) |
| Migration                                                             | [0014_mock_exams.ts](../packages/backend/src/database/migrations/0014_mock_exams.ts)                                                                                                                                                                       | [Migrator.test.ts](../packages/backend/src/runtime/database/Migrator.test.ts), [TableDefinitions.test.ts](../packages/backend/src/testing/TableDefinitions.integration.test.ts)                                                                                                                                                                                                                               |

## Workspaces

```text
apps/api/src/        main.ts server.ts layers.ts migrate.ts
apps/worker/src/     main.ts worker.ts layers.ts status.ts
packages/backend/src/
  http.ts worker.ts database.ts telemetry.ts   the only package exports
  layers.ts                                    every module and workflow layer, one list
  modules/<module>/
  workflows/<workflow>/
  database/          tables/<owner>.ts, migrations/<number>_<owner>.ts, migrations/index.ts
  runtime/           http/ mcp/ database/ jobs/ worker/ storage/ email/ observability/ config/
  seed/              catalogue and demo data
  testing/           helpers shared by tests, and the E2E server
```

The applications are composition roots: they read the environment, choose adapters that differ between processes, build layers, start and stop the process. Each has its own Dockerfile. Business code, the HTTP application and the job consumers live in `packages/backend`, so API tests and the E2E server never import an application. Only `apps/api` runs migrations.

`@inzpro/backend` exports `./http`, `./worker`, `./database` and `./telemetry`, nothing else. No frontend and no `apps/e2e` depends on it, and neither application imports the other. The [architecture policy](../packages/tools/src/oxlint/architecture-policy.ts) lists what each workspace may import.

## Modules and workflows

A module owns a business area and the writes to its data.

| Module              | Owns                                                                                    |
| ------------------- | --------------------------------------------------------------------------------------- |
| `identity`          | Account, its link to Better Auth, profile name, privacy and account status.             |
| `staff`             | Roles, permissions, team changes and their audit, the last-admin guard.                 |
| `qualifications`    | Paths, specializations, exam sessions and the official qualification process.           |
| `preparation`       | A learner's paths, goals, dates, checklist and access to learning on a path.            |
| `sources`           | Source documents, editions, units, syllabi, edition comparison, ELI import, PDFs.       |
| `learning-content`  | Questions, knowledge checks, revisions, references, verification and publication.       |
| `learning`          | What the study modes share: review scheduling, session and round rules, the daily plan. |
| `written-study`     | Written sessions, answers, reviews, evidence, progress, coverage, notes, favourites.    |
| `oral-study`        | Oral sessions, self-assessment, mini-quizzes, reviews, evidence, progress.              |
| `mock-exams`        | Blueprints, attempts, drafts, deadlines and scoring.                                    |
| `gamification`      | XP ledger, rewards, badges, streaks and rankings.                                       |
| `notifications`     | The notification centre.                                                                |
| `submissions`       | What learners send in and its handling status.                                          |
| `editorial-work`    | The work item queue, assignments, history and redaction.                                |
| `public-profile`    | Read model of the public profile. Writes nothing.                                       |
| `content-catalogue` | The team's read model across content. Writes nothing.                                   |

A workflow owns a process that crosses modules and has no natural owner among them. Using several modules is not enough: submitting a written answer stays in `written-study`.

| Workflow                | Coordinates                                              |
| ----------------------- | -------------------------------------------------------- |
| `chamber-data-checks`   | Stale chamber data and the work items it opens.          |
| `editorial-publishing`  | Drafts, revisions and publication with their work items. |
| `source-editorial`      | Source changes with the editorial work they cause.       |
| `submission-processing` | Receiving a submission and opening its work item.        |
| `material-updates`      | Material changes, their effect and the notices.          |
| `exam-date-changes`     | Edited exam session dates and the notices about them.    |
| `path-reset`            | Deleting a learner's private state of one path.          |
| `account-deletion`      | Deletion request, cleanup, anonymization and retention.  |

### Dependencies

- A module or workflow imports another module only through its `public.ts`, type imports included.
- The permitted edges are listed in the architecture policy and form no cycle. A new edge starts there.
- A module never imports a workflow.
- `learning-content` may use `sources`, never the reverse.
- `runtime/` and `database/` import no module and no workflow. The exceptions are the root `layers.ts`, `testing/`, and a table file, which may import its owner's `domain/`.
- A shared write between two data owners, such as deleting progress for a path reset and for account deletion, is an operation each owner exports and the workflows call.
- What a module deletes for a learner is its `<Module>AccountData` service in `application/`, public, with `forgetAccount(userId)` for account cleanup and `resetPath(userId, pathId)` for a path reset, each only where the module has such data. It opens no transaction: the workflow's covers every owner. See [WrittenStudyAccountData](../packages/backend/src/modules/written-study/application/WrittenStudyAccountData.ts) and [CleanUpAccountCommand](../packages/backend/src/workflows/account-deletion/application/CleanUpAccountCommand.ts), which calls them. `staff` and `notifications` use the same form for data that no path owns.

## Inside a module

```text
written-study/
  public.ts
  layers.ts
  domain/             StudyMaterial.ts WrittenReviewPolicy.ts
    session/          StudySession.ts WrittenStudySessionDecider.ts
  application/        StudySessionStart.ts WrittenEvidence.ts
    session/          StartStudySessionCommand.ts SubmitAnswerCommand.ts GetSessionQuery.ts
    ports/            StudySessionRepository.ts StudySessionReader.ts
  infrastructure/
    persistence/      CandidateStatements.ts ReviewReadStatements.ts
      session/        SqlStudySessionRepository.ts SessionWriteStatements.ts
  http/               WrittenStudyHandlers.ts WrittenStudyResponseMapper.ts
  testing/            StudyFixtures.ts StudySessions.integration.test.ts
```

Create a folder only when it has content, such as `jobs/`, or `http/SharedResponseMapper.ts` when other modules return the module's wire shapes. A workflow has the same shape.

A larger module groups `application/`, `domain/` and `infrastructure/persistence/` by feature, one directory per area, with the same area names in all three:

| Module              | Areas                                                                      |
| ------------------- | -------------------------------------------------------------------------- |
| `sources`           | `documents/` `editions/` `eli-import/` `source-pdf/` `reading/` `syllabi/` |
| `learning-content`  | `written/` `oral/` `knowledge-check/`                                      |
| `content-catalogue` | `written/` `oral/` `reference/`                                            |
| `editorial-work`    | `guidelines/` `work-items/`                                                |
| `written-study`     | `session/` `review/` `material/` `personal/`                               |
| `oral-study`        | `session/` `review/` `quiz/` `material/` `personal/`                       |

- A directory holds at least three production files, and a test moves with the file it tests. An area with fewer stays at the top of its layer, so a layer has directories only for some of its module's areas.
- A file that files of several areas import, or that belongs to no area, stays at the top, as do the module-wide `*Errors` and `*AccountData`.
- A module with a few operations stays flat. `domain/` and `infrastructure/persistence/` get directories only in a layer with more than about 12 production files that belong to at least two areas.
- `http/`, `testing/` and `application/ports/` are not grouped by area.

| Place                         | Files                                                                  | May import, besides libraries and `@inzpro/domain`                                                                                                    |
| ----------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `domain/`                     | Models, `*Decider`, `*Policy`, rules, `*Errors`                        | Own `domain/`; pure values and rules from a permitted `public.ts`                                                                                     |
| `application/`                | `*Command`, `*Query`, `*Errors`, application services                  | `domain/`, ports, other modules' `public.ts`, `Transaction`, the port types below                                                                     |
| `application/ports/`          | `*Repository`, `*Reader`, `*Scheduler`, `*Queue`, `*Client`, `*Errors` | `domain/`, the errors of the contract and the port types below                                                                                        |
| `infrastructure/persistence/` | `Sql*Repository`, `Sql*Reader`, `*Statements`                          | Ports, their errors, `domain/`, `database/`, `runtime/`                                                                                               |
| `infrastructure/<concern>/`   | Other adapters, such as `jobs/*Queue`, `integrations/Http*Client`      | Ports, their errors, `domain/`, `runtime/` without `runtime/database/`                                                                                |
| `http/`                       | `*Handlers`, `*RequestMapper`, `*ResponseMapper`                       | `application/` without ports but `*Reader`, `domain/`, `runtime/http`, `@inzpro/api-contracts`, the page types, any permitted `Shared*ResponseMapper` |
| `http/Shared*ResponseMapper`  | Shared wire shapes                                                     | Own `domain/`, `@inzpro/api-contracts`, `runtime/storage`                                                                                             |
| `mcp/`                        | `*Toolkit`, `*Tools`, `*Mapper`                                        | `application/` without ports but `*Reader`, `domain/`, `runtime/mcp`, `runtime/http`, the page types, any permitted `Shared*ResponseMapper`           |
| `jobs/`                       | `*Handler`                                                             | `application/` without ports, `domain/`, `runtime/jobs`                                                                                               |
| `testing/`                    | Fixtures, doubles, their contracts and scenario tests                  | What it tests                                                                                                                                         |

The port types are `InfrastructureError`, the page types `CursorPage` and `OffsetPage` from `@inzpro/domain/common/pagination`, and what `runtime/database/CursorPagination.ts` and `runtime/database/OffsetPagination.ts` export for pages, such as `CursorPageRequest` and `mapCursorPage`. A handler maps a page with `mapCursorPage` or `mapOffsetPage`. `domain/` imports nothing from `database/` or `runtime/`. `layers.ts` wires the module's adapters, services and handlers, so it may import every folder of its own module.

Every file has a role. A file that matches none is an error; a new kind of file starts with its entry in the lint policy.

### Better Auth, sessions and user locks

Better Auth's instance, options and hooks, with their `Effect.run` bridge, stay in [`packages/auth`](../packages/auth/src/index.ts), and the `Authentication` middleware in [`runtime/http`](../packages/backend/src/runtime/http/Authentication.ts). [`identity`](../packages/backend/src/modules/identity/public.ts) puts its part into the usual folders:

| Concern                               | Files                                                                                                                        |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| The route that hands requests over    | `http/AuthHandlers.ts`, exporting `layer`                                                                                    |
| A write Better Auth has to make       | `application/ports/<Concept>Repository.ts`, implemented by `infrastructure/integrations/Auth<Concept>Repository.ts`          |
| A read of sessions or accounts        | `application/ports/<Concept>Reader.ts`, implemented in `infrastructure/persistence/` like any reader                         |
| Locking an account for another module | `application/ports/UserLockRepository.ts`, its `Sql` adapter and statements, and a public `application/UserLocks.ts` service |

A write Better Auth does not have to make is an ordinary repository. Better Auth does not run in the caller's transaction, so a command calls such a repository outside it.

### public.ts

The whole public surface of a module, as named re-exports. It is the one place besides the package entries where re-exporting is allowed, and `export *` is not.

```ts
export { StaffAccess } from './application/StaffAccess.js'
export { StaffChanges } from './application/StaffChanges.js'
export type { QuestionActivity, SourceActivity } from './domain/StaffActivity.js'
export { StaffPermissionMissing } from './domain/StaffErrors.js'
```

Export business capabilities (`StaffAccess`, `WrittenEvidence`, `DailyPlans`), never one service with everything. A public service hides its dependencies in its layer, declares its errors, and runs inside the caller's transaction. Nothing from `infrastructure/`, `http/` or `jobs/` is exported, and no repository, reader or statements. An error another module or an HTTP handler must handle lives in `domain/` or `application/`, not in `ports/`.

A check another module needs, such as access, is a `require` method of a public `<Name>Access` service, never a function or a reader: [StaffAccess](../packages/backend/src/modules/staff/application/StaffAccess.ts) and [PreparationAccess](../packages/backend/src/modules/preparation/application/PreparationAccess.ts) are the examples. No module imports a reader, repository or statements from another's `public.ts`.

`http/` is private except its [shared response mappers](#shared-response-mappers). The owner of an endpoint maps its response; a larger shape that several endpoints share is a read model exported by its owner through `public.ts`.

### Shared response mappers

A contract shape that other modules return inside their own responses, such as resolved rich content or a question's source reference, has one mapper in its owner's `http/SharedResponseMapper.ts`; a module that needs several names each `Shared<Topic>ResponseMapper.ts`. It only converts domain values to `@inzpro/api-contracts` types, declares the type it returns and holds no decision. It is the one kind of file that the `http/` of another module, one that may depend on the owner, can import from the owner's `http/`. `application/` never sees a wire shape and `public.ts` does not export it. A shape only its own endpoints return stays in an ordinary mapper.

### layers.ts

Wires the module's adapters, services, HTTP handlers and job handlers, and nothing else. The root `packages/backend/src/layers.ts` lists every module, and the applications supply what differs per process. Where a module's service needs another module's public service, the root provides it in place, `Notifications.services.pipe(Layer.provide(Identity.services))`: layers are memoized, so nothing is built twice, and the ports stay open for `adapters`. Capture long-lived dependencies when a layer is built; read the actor, the time and the transaction during the operation. Prefer `Layer.provide`, and use `Layer.provideMerge` only when the dependency must stay available. A Layer is declared only in an adapter, a service or `layers.ts`.

## Naming

- Files are PascalCase and say their role: `SubmitAnswerCommand.ts`, `SqlStudySessionRepository.ts`. Directories are kebab-case. No dot suffixes such as `.command.ts`.
- Lowercase exceptions: `main`, `server`, `worker`, `status`, `env`, `migrate`, `layers`, `public`, the package entries, tables, migrations and tool configuration.
- A test is `X.test.ts` or `X.integration.test.ts` beside `X.ts`. A scenario over several files lives in `testing/`.

| File            | Exports                     |
| --------------- | --------------------------- |
| Command         | `execute`                   |
| Query           | `execute`                   |
| Decider         | `decide`, `evolve`          |
| Policy          | Names of the business rules |
| Job handler     | `handle`                    |
| Adapter         | `layer`                     |
| Handlers        | `layer`                     |
| Response mapper | `toResponse`, `to…Response` |
| Request mapper  | Names of what it reads      |

A mapper converts in one direction and is named for it: `*ResponseMapper.ts` turns domain values into wire shapes, `*RequestMapper.ts` turns a payload into what `application/` takes. A function that returns a wire shape ends in `Response`, never `Dto`.

- Import a module of operations as a namespace with the file's name (`import * as SubmitAnswerCommand from './SubmitAnswerCommand.js'`). Import services, schemas, errors and constants by name.
- Imports are relative inside a module and use `~backend/` between modules: `~backend/modules/preparation/public.js`. Between workspaces, use package exports.
- A variable holding a service has the service's full name: `const studySessionRepository = yield* StudySessionRepository`, `const transaction = yield* Transaction`. Never `repository` or `tx`.
- A span is named `<Module>.<File>.<function>`: `WrittenStudy.SubmitAnswerCommand.execute`, `MockExams.SqlMockExamAttemptReader.details`. The module or workflow is written in PascalCase. Outside them its place is taken by the folder in `runtime/` (`Jobs.JobQueue.process`, `Database.Transaction.run`), by `Seed` or `Testing`, and by `Api` or `Worker` in the applications. In the packages whose spans the backend's traces carry, the package takes it: `Email.EmailService.send`, `Redis.RateLimiter.consume`, `Auth.UserName.generateUserName`. A name is written out as text and used once. Spans in test files are free.
- The id of a service, queue or row class is `backend/<owner>/<Name>`, where the owner is a module, a workflow or, in `runtime/` and `database/`, the folder, as in [FileUploads](../packages/backend/src/runtime/storage/FileUploads.ts).

## Effect

- A named operation is `Effect.fn`; an internal helper that needs no span is `Effect.fnUntraced`. Use `Effect.gen` for several steps and `pipe` for short transformations.
- A dependency is a `Context.Service` provided by a `Layer`. A plain function that needs neither injection nor hidden dependencies stays a plain function.
- `Effect.run*` and `ManagedRuntime` appear only in `main.ts`, `runtime/`, `testing/` and the Better Auth bridge in [`packages/auth`](../packages/auth/src/index.ts). Domain and application code has no `async`, `await` or `new Promise`.
- Expected failures are in the error channel: no `throw`, `Effect.die` or `orDie` in a module or workflow, no `Option.getOrThrow`, no non-null assertion. Never drop an error with `Effect.ignore` or a catch-all.
- Fibers are forked only in `runtime/`, `jobs/` and the root `layers.ts`, which starts the worker's consumers.
- Configuration is read with `Config`, secrets as `Redacted`. Only the applications load environment files; the backend never reads `process.env`.

## Domain

Domain code is pure: no SQL, HTTP, queue, configuration, service, clock or randomness. Time, identifiers and drawn values arrive as arguments.

Model states with Schema and derive types from it: `Schema.Struct`, `Schema.TaggedUnion` for variants, branded identifiers from `@inzpro/domain`, `Option` for absence, `DateTime.Utc` and `Duration` for time. [ADR-0027](adr/0027-schema-ownership-and-module-layers.md) says where vocabulary, DTOs, models and rows live, and [ADR-0014](adr/0014-shared-http-contracts-and-client.md#dates) how dates cross boundaries. Decode data once, where it enters: HTTP, database, queue, external service, configuration.

### Policies and Deciders

A rule is a function in `domain/`: synchronous for a calculation, an `Effect` when it can fail for a business reason. There is no own `Result` type.

A Decider is for a model with a complex lifecycle: study sessions, mock exam attempts, work items and the editorial workflow. Marking a notification read or changing a setting does not get one. `decide` turns the current state and a command into events or a domain error; `evolve` applies one event. Events are values between the two. There is no event store; a history the product needs, such as learning evidence or the XP ledger, is that module's own table.

[WrittenStudySessionDecider](../packages/backend/src/modules/written-study/domain/session/WrittenStudySessionDecider.ts) is the example to copy. The commands are a `Data.taggedEnum` in the Decider's file and the events another in [`<Model>Event.ts`](../packages/backend/src/modules/written-study/domain/session/WrittenStudySessionEvent.ts) beside it, which an adapter may import. A table in the Decider's file keys what `decide` returns by the command's tag, which keeps it narrow for each command. [`Decisions`](../packages/backend/src/modules/written-study/domain/session/WrittenStudySessionDecider.ts) gives each command the events it emits and the errors it can raise; where every command raises the same error, [`EmittedEvents`](../packages/backend/src/modules/editorial-work/domain/WorkItemDecider.ts) gives the events alone. `Deciders` holds one function per command without a span of its own, and `decide`, an `Effect.fn`, picks it, declares the `Effect.Effect` looked up in that table as what it returns and is the one span; `evolve` applies an event with `$match`.

## Application

A command owns one intent: access checks, the transaction, lock order, domain decisions and writes. A query owns one read that does something: it checks access, composes reads or computes. A read that needs none of that, such as listing the actor's own notifications, needs no query: the handler calls the reader port itself. Never write a query that only forwards to a reader. Repositories, schedulers and queues are out of a handler's reach. A job calls a command, a query or an application service.

```ts
export const execute = Effect.fn('Notifications.MarkNotificationReadCommand.execute')(function* (
  input: Input,
) {
  const notificationRepository = yield* NotificationRepository
  const notificationReader = yield* NotificationReader
  const readAt = yield* DateTime.now

  const marked = yield* notificationRepository.markRead(input.userId, input.notificationId, readAt)

  if (!marked) {
    return yield* new NotificationNotFound()
  }

  return yield* notificationReader.countUnread(input.userId)
})
```

A command that locks, decides and writes opens one transaction around those steps, as [SubmitAnswerCommand](../packages/backend/src/modules/written-study/application/session/SubmitAnswerCommand.ts) does.

- A file of `application/` that is no command or query holds a step with logic of its own that several operations share, such as [StudySessionStart](../packages/backend/src/modules/written-study/application/StudySessionStart.ts). One that only forwards a port call or fills in an argument of another module's service is not written; the operation makes the call itself. A public service is the exception, since it is how another module reaches a port.
- A command never calls another command. Writes several commands share are plain functions in `application/`, which run inside the caller's transaction and never open their own. They become a `Context.Service` named after what it does, with a `static readonly layer`, only when `public.ts` exports them to other modules.
- A change that must survive a refusal commits in a transaction of its own: an exam that ran out of time stays finished when the command that found it refuses. [AttemptExpiry](../packages/backend/src/modules/mock-exams/application/AttemptExpiry.ts) shows where that transaction goes. A command that can look before it writes commits the change first (`expireDueAttempt`). A command whose own locked rule discovers it lets the refused transaction roll back, then commits the change and refuses (`refuseExpired`). A shared function that commits takes the command's `Transaction` service as an argument, because only a command obtains it.
- A command returns everything the handler answers with, apart from what the request already carries, as domain values, and never a wire shape. What it has to read back of its own write it reads inside the transaction that wrote it, so a concurrent change cannot turn a success into a failure; a row it just wrote and does not find is an `InfrastructureError`. See [SubmitAnswerCommand](../packages/backend/src/modules/written-study/application/session/SubmitAnswerCommand.ts). A command of one atomic statement, such as the one above, reads right after it.
- A query is read-only through all its dependencies: no repository, no `Transaction`, no write.
- `execute` takes one value: a single obvious argument directly, such as a key, several as one `Input` object, as [SaveAttemptDraftCommand](../packages/backend/src/modules/mock-exams/application/SaveAttemptDraftCommand.ts) does. The signed-in user is `userId` in an operation on their own data and `actorId` in one that checks a team permission, where `userId` names the account acted on. Either comes from the session; an identifier in a URL is data, never the actor.
- A permission that can be revoked while the request runs is checked inside the transaction of the write it guards, after a lock the revocation also takes: [`StaffChanges.perform`](../packages/backend/src/modules/staff/application/StaffChanges.ts) for a team permission, `lockUser` or the assignment share lock for path access, as in [SubmitAnswerCommand](../packages/backend/src/modules/written-study/application/session/SubmitAnswerCommand.ts). A check before the transaction only refuses early. The exceptions are single statements on the learner's own data that a path reset keeps: a note, a favourite and dismissing the exam feedback prompt. [MarkFavoriteCommand](../packages/backend/src/modules/written-study/application/personal/MarkFavoriteCommand.ts) and [DismissExamFeedbackCommand](../packages/backend/src/modules/submissions/application/DismissExamFeedbackCommand.ts) check access right before theirs.
- A command or query on a learner's path calls [`PreparationAccess.require`](../packages/backend/src/modules/preparation/application/PreparationAccess.ts) with the actor, the path and the exam part it needs.
- A worker or seed operation has its own command. There is no flag that skips authorization. A seed command that checks no permission is named `Seed*Command`, stays out of `public.ts` and the application's services, and only `seed/` and tests may import it.
- Repeating an operation is safe through business keys, versions and conditional writes, not a client idempotency key. The same intent returns the stored result without a second effect; a conflicting one is a business error.

### Staff authorisation

Every admin operation asks the public surface of `staff`. A read calls `StaffAccess.require` with the actor and the permission it needs. A change wraps its work in `StaffChanges.perform` inside its own transaction: it takes the access lock, so revoked access cannot be used by a request already waiting, checks the permission, runs the operation and records the activity. The `staff` module is the example to copy, including for a list paged by offset: [the query](../packages/backend/src/modules/staff/application/ListTeamQuery.ts), [its reader](../packages/backend/src/modules/staff/infrastructure/persistence/SqlTeamReader.ts) and [the handlers](../packages/backend/src/modules/staff/http/StaffHandlers.ts).

### Ports

A port is a `Context.Service` in `application/ports/`, described by what the application needs, not by the technology. Identify it as `backend/<module>/<Name>`.

```ts
export class NotificationRepository extends Context.Service<
  NotificationRepository,
  {
    readonly markAllRead: (
      userId: UserId,
      readAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/notifications/NotificationRepository') {}
```

The excerpt keeps one method of [the port](../packages/backend/src/modules/notifications/application/ports/NotificationRepository.ts).

A repository serves commands: locking reads and writes. A reader serves reads: projections, joins, aggregates and pages, without writes or locks. A statement that locks is named `lock…`. Split them by business responsibility, not one per module or per method. A scheduler asks for work to happen later.

A client is an external service the application calls, such as [ELI](../packages/backend/src/modules/sources/application/ports/EliClient.ts). Its [adapter](../packages/backend/src/modules/sources/infrastructure/integrations/HttpEliClient.ts) in `infrastructure/integrations/` decodes every response by Schema, gives each attempt a timeout, repeats only a failure that can pass on its own and only a fixed number of times, limits what it reads, follows a redirect only within the service's origin, and keeps secrets and payloads out of its errors.

A reader reaches no SQL that writes. A statements file that reads for a reader contains no `INSERT`, `UPDATE`, `DELETE`, `MERGE` or `TRUNCATE`, and neither does anything it imports, so writes live in their own file: `<Topic>ReadStatements.ts` and `<Topic>WriteStatements.ts`. A repository may use both. A row lock is not a write, but it is the repository's.

## Persistence

`Sql*` adapters and `*Statements` are the only places with SQL. Queries are written as in [SQL](../CODING_STANDARDS.md#sql), with these names: statements in `<Topic>Statements.ts`, table definitions in `database/tables/<owner>.ts` ([ADR-0035](adr/0035-sql-through-typed-table-definitions.md)), pagination from `runtime/database/CursorPagination.ts` and `runtime/database/OffsetPagination.ts`. Pagination behaviour is in [ADR-0014](adr/0014-shared-http-contracts-and-client.md#paginated-collections).

An adapter persists what it is given: it chooses no status or kind, applies no domain rule, raises no business decision of its own and opens no transaction. It translates storage results into the port's errors. Writing the rows of one aggregate in one method is persistence; appending a history entry is its own method, `add…Event`, `add…Change` or `add…Activity`, which the command calls next to the write. A reader bounds every lookup and list and returns stored values: a command or query applies the rule to them, such as a deadline or a study day.

```ts
markAllRead: Effect.fn('Notifications.SqlNotificationRepository.markAllRead')(function* (userId, readAt) {
  yield* statements.markAllRead({ userId, readAt })
}, InfrastructureError.wrap('NotificationRepository')),
```

- Every table has one owner file, and a module imports only its own. A read model that joins another owner's tables is listed in the lint policy with its reason. Writes to another owner's data go through its public operations. The exception is a column listed in `crossOwnerWrites`, with its writer and reason: `staff` changes `users.role` ([ADR-0028](adr/0028-admin-application-roles-and-staff-permissions.md)).
- A new table with learner data is classified for account deletion and path reset ([ADR-0023](adr/0023-account-deletion-and-retention.md)); a test fails for an unclassified one.
- Migrations are one set ordered by owner, `migrations/<number>_<owner>.ts`, statically imported by `migrations/index.ts`. A number is used once. Until a released database holds data to keep, a change edits its owner's file and local databases are recreated with `pnpm --filter @inzpro/backend db:reset` ([Bootstrap migrations](architecture.md#bootstrap-migrations)); after that, numbers only grow and released files do not change.
- Queue tables belong to Effect ([background-jobs.md](background-jobs.md#the-job-table-belongs-to-effect)).

## Transactions and concurrency

`Transaction.run` from `runtime/database/Transaction.ts` runs an operation atomically, across modules when needed. A business failure rolls back and reaches the caller unchanged; a failure of the database itself is an `InfrastructureError`. A nested `run` is a savepoint.

A single atomic statement needs no transaction. A row lock that only serializes writers is `FOR NO KEY UPDATE`: `FOR UPDATE` also blocks every insert that references the row. Do not call an external service or file storage while holding one. Choose row locks, expected versions, unique constraints or conditional updates per case. Operations that lock the same resources take them in one documented order ([lock order](architecture.md#api-modules)).

## Errors

Every error is a `Schema.TaggedError`.

| Kind                 | Declared in                      | Example                  |
| -------------------- | -------------------------------- | ------------------------ |
| Business rule        | `domain/*Errors.ts`              | `SessionAlreadyFinished` |
| Use case             | `application/*Errors.ts`         | `StudyDocumentNotFound`  |
| Infrastructure       | `runtime/InfrastructureError.ts` | `InfrastructureError`    |
| Transport (contract) | `@inzpro/api-contracts`          | `StudySessionNotFound`   |

**Where an error lives.** `domain/` holds what the model's own rules refuse, such as a transition the state does not allow. `application/` holds what a use case refuses, such as something the actor cannot find or may not use. A port reports absence as an `Option`, and the use case raises its error. Something that does not exist is always `<Thing>NotFound`, declared where it is refused: in [MockExamApplicationErrors](../packages/backend/src/modules/mock-exams/application/MockExamApplicationErrors.ts) for a lookup, in [StaffErrors](../packages/backend/src/modules/staff/domain/StaffErrors.ts) when a policy also refuses it. `Missing` names only a permission or role the actor lacks.

**Infrastructure.** An adapter turns every failure the application cannot react to into the one `InfrastructureError`, which carries the `service` and the private `cause`. `InfrastructureError.wrap('Name')` maps the storage errors (SQL, row decoding, a missing row, the queue store, a failed foreign call) and lets business errors and `InvalidCursor` pass. A port declares its own error only when a caller reacts to it differently, such as an unreachable external source or a missing file.

**At the HTTP boundary** one middleware logs an `InfrastructureError` once, with cause, service and endpoint, tags the span and answers 500. The handler neither names nor logs it, and it never reaches the contract. The contract declares 500 once for the whole API, so endpoints do not list it. In a job the same error is an ordinary failure and the queue retries. Defects and interruption stay distinct from expected errors.

**Contract errors** carry their `type` (snake_case) and English `message`, so a handler writes `new NotificationNotFound()`. Clients choose what to show by `_tag`.

```ts
export class NotificationNotFound extends Schema.TaggedError<
  NotificationNotFound,
  { readonly brand: unique symbol }
>()(
  'NotificationNotFound',
  contractError('notification_not_found', 'This notification does not exist.'),
  NotFoundAnnotations(),
) {}
```

`contractError` gives both fields a constructor default only: decoding still requires them.

## HTTP

A `*Handlers` file implements one contract group on `ServerApi`, the contract plus the server's boundary. A handler takes the actor from `CurrentUser`, calls one operation (a command, a query, an application service or a reader), maps each business error to a contract error and shapes the response. It holds no business logic.

A large group is split by area: each `<Area>Handlers` file beside it exports `handlers`, the implementations of that area's endpoints, and the group's file composes them into its `layer` with `handleAll`, as [WrittenStudyHandlers](../packages/backend/src/modules/written-study/http/WrittenStudyHandlers.ts) does. What the areas share goes into a mapper or an `*Errors` file of `http/`.

A handler reads nothing after a command: it maps what the command returns. Its response mapper may still resolve what other modules own, such as references and asset addresses. A GET handler may run a command before its query when the read has to show the effect of time, such as finishing an exam whose deadline passed before returning it. The command owns that write and the query stays read-only.

```ts
.handle('MarkNotificationRead', ({ params }) =>
  CurrentUser.pipe(
    Effect.flatMap(user =>
      MarkNotificationReadCommand.execute({
        userId: user.id,
        notificationId: params.notificationId,
      }),
    ),
    Effect.map(toUnreadCount),
    Effect.catchTags({ NotificationNotFound: () => Effect.fail(new NotificationNotFound()) }),
  ),
)
```

Every endpoint except the health check declares one rate limit in its contract, and a test fails for one without it ([ADR-0026](adr/0026-api-rate-limiting.md)). A daily quota is different: the handler consumes it after decoding. Endpoint middleware goes before `Authentication`, which has to wrap an account limit, as in the [notification endpoints](../packages/api-contracts/src/modules/notifications/api.ts): a limit on each endpoint, then `Authentication` on the group.

A request body is limited to 2 MiB, and a larger one is answered with 413 `PayloadTooLarge`. A route that hands the request to a library's own handler uses `fromBoundedWebHandler`, or the library reads the body past the limit.

An unmapped business error does not compile. Write each endpoint's mappings out in its handler. Handlers may share the function that builds one error, but never an object of mappings, as [MockExamHandlers](../packages/backend/src/modules/mock-exams/http/MockExamHandlers.ts) shows. Contracts stay organized by product feature in `api-contracts`, which keeps its own file layout; they need not mirror the modules.

## Jobs and the worker

The queue mechanics, retries and diagnosis are in [background-jobs.md](background-jobs.md). A job has three parts:

| File                                            | Role                                                                     |
| ----------------------------------------------- | ------------------------------------------------------------------------ |
| `application/ports/AttemptDeadlineScheduler.ts` | What the application needs done later.                                   |
| `infrastructure/jobs/AttemptDeadlineQueue.ts`   | Payload Schema and the offer to the queue.                               |
| `jobs/AttemptDeadlineHandler.ts`                | `handle`: takes the decoded payload and calls one application operation. |

`runtime/jobs` and `runtime/worker` run and [supervise](background-jobs.md#supervision-and-health) the consumers; `apps/worker` composes them.

A module's MCP tools are a `<Area>Toolkit` and its handlers, `<Area>Tools`, in `mcp/`. A tool declares `dependencies: [CurrentStaff]` and calls the same commands and queries as the endpoints. A tool that changes data also lists what its command requires, and only its `Toolkit` may import `Transaction` to name it. Its `layers.ts` exports `McpServer.toolkit(...)` with the handlers provided, and the root `layers.ts` lists it in the `registrations` of the server ([mcp.md](mcp.md)).

A queue is registered in two places. The `layers.ts` of its owner exports its layer as `queues` and its process loop as `consume<Jobs>`, as in [account-deletion](../packages/backend/src/workflows/account-deletion/layers.ts). The root [`layers.ts`](../packages/backend/src/layers.ts) lists `queues` in `requestQueues` when a request can offer a job, else in `workerApplication`, and supervises the loop in `startJobConsumers`.

A periodic job has no command to offer it. Next to the queue layer, `infrastructure/jobs/<Concept>Queue.ts` exports a `schedule<Jobs>` loop that offers one job per period under an ID naming that period, so restarts and several workers offer it once, and logs a failed offer and carries on. It is exported and supervised like a process loop. The [upload purge](../packages/backend/src/runtime/storage/UploadPurgeJob.ts) is the reference for the loop; being in `runtime/`, outside a module's folders, it shares a file with its consumer.

- A command offers a job inside its transaction, so the job exists only if the change commits.
- Delivery is at least once: a handler checks the current state and repeats no business effect. A job that is out of date succeeds without effect and returns `jobSkipped`, so it can be told from a completed one.
- A payload holds identifiers and versions, no secrets or private content. The handler loads current data.
- One level owns retries of a job: the queue. Do not add a retry around it. A client adapter repeats its own request.
- Calendar work is planned as a local time in Europe/Warsaw.

## File storage

`runtime/storage` owns stored and pending files, the storage adapter, the upload lifecycle and the purge of abandoned uploads. It knows no permission and keeps no activity record: the module that owns the content has the command, checks the permission through `staff` and calls storage. An object is written before the transaction, under a new key recorded as pending first; the transaction only records the stored file and removes the pending row. The [upload of a source PDF](../packages/backend/src/modules/sources/application/ConfirmSourcePdfCommand.ts) is the example to copy.

## Logs and telemetry

[ADR-0022](adr/0022-diagnostics-and-telemetry.md) applies to all backend code. An error is logged once, where it is finally handled.

- Levels: `error` for a failure someone must fix, `warn` for degraded operation (a fallback, a lost connection), `info` for lifecycle events, `debug` for diagnosis only. HTTP request completion is logged at info with method, path without query parameters, status and duration.
- A log message or annotation takes identifiers: never a whole request or payload, an e-mail or IP address, a token, a code or note content.
- Span attributes follow the OpenTelemetry semantic conventions; our own take the `app.` prefix.

## Tests

Backend tests use `@effect/vitest`. [ADR-0015](adr/0015-monorepo-structure-toolchain-and-verification.md#local-services-and-tests) covers the test services.

| Project       | Files                   | Environment                                |
| ------------- | ----------------------- | ------------------------------------------ |
| `unit`        | `*.test.ts`             | None: passes without Docker or env files.  |
| `integration` | `*.integration.test.ts` | Real PostgreSQL, Redis and object storage. |

`apps/worker` has one start-up test, which runs the complete worker on a database of its own, so it takes no other test's jobs.

`pnpm exec turbo test:unit` and `scripts/with-test-services.sh pnpm exec turbo test:integration` run one kind each across the workspaces, and `pnpm test:coverage` measures both.

Every file with logic has its own test beside it, and scenario tests over several files come on top. `notifications` and `mock-exams` are the examples to copy; the paths below are inside `modules/mock-exams` unless they name another folder.

| File                             | Its test                                                                                                       | Example                                                                                                                                        |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Decider, policy, rule            | `X.test.ts`: a table of cases, `it.prop` over the domain Schemas and a golden test of an algorithm             | `domain/ExamDrawPolicy.test.ts` (golden draw and properties), `domain/MockExamAttemptDecider.test.ts`                                          |
| Command, query, service          | `X.test.ts` with layers for what it reaches: `Layer.mock`, or an in-memory port if it needs state              | `application/StartAttemptCommand.test.ts`, `application/AttemptFinalization.test.ts`, `notifications/application/NotificationDelivery.test.ts` |
| Its transactions and concurrency | A database scenario as well, in `testing/`                                                                     | `testing/AttemptClock.integration.test.ts`                                                                                                     |
| `Sql*Repository`, `Sql*Reader`   | `X.integration.test.ts` against the database, which also covers its `*Statements`                              | `infrastructure/persistence/SqlMockExamAttemptReader.integration.test.ts`                                                                      |
| `*Handlers`                      | `X.integration.test.ts` over HTTP, for what no scenario reaches: authentication, permissions, missing, invalid | `http/MockExamHandlers.integration.test.ts`                                                                                                    |
| `*Tools`                         | `X.test.ts` with `McpTest` and `CurrentStaff` provided                                                         | `modules/identity/mcp/IdentityTools.test.ts`                                                                                                   |
| Job handler, queue               | A test of what it does and of a redelivered job                                                                | `jobs/AttemptDeadlineHandler.test.ts`, `infrastructure/jobs/AttemptDeadlineQueue.integration.test.ts`                                          |
| Client adapter                   | `X.integration.test.ts` against a local fake server, never the real service                                    | `sources/infrastructure/integrations/HttpEliClient.integration.test.ts`                                                                        |
| Response mapper                  | `X.test.ts`: every shape, checked against the contract Schema                                                  | `http/MockExamResponseMapper.test.ts`                                                                                                          |
| `runtime/`                       | `X.test.ts`, or `X.integration.test.ts` where it needs a service                                               | `runtime/worker/BacklogWatch.test.ts`, `runtime/storage/StoredFiles.integration.test.ts`                                                       |

A module's own tests catch a broken rule in that module; a test of another module does not count. A test that protects a filter, a condition or a lock is checked once by removing that line and seeing it fail.

A test says something no other test of the module says. Scenarios call over HTTP, so they already prove what an endpoint answers in the states they set up; a handler test keeps only what they do not reach and does not repeat them. A use case test does not repeat the rules of its policy.

### What a test must prove

- **Deletions and changes.** A test of a statement that deletes or updates, a port contract included, sets up next to the target a second learner and the same learner on a second path, and whatever else its key holds apart (exam part, session, position), then checks that they stayed as they were. A test that another learner cannot read something proves nothing about a write.
- **Locks.** A lock is proven against the database with `overlap` from `testing/Overlap.ts`, which holds the first transaction open until the database reports the second one blocked (`waiters` says how many). Overlap the operation with the one it serializes; where no outcome tells the two apart, overlap it with a holder of the same lock. A journal of calls on mocks shows only that the lock was asked for, and `Effect.all` with concurrency does not make operations overlap.
- **Concurrency.** The test names the answer of each operation, the business error of the refused one included. "One succeeds and one fails" passes with a 500.
- **Properties.** A property does not compute its expectation the way the rule does. Build inputs whose answer is known from how they were built.
- **Order.** A use case test fixes only the order a rule needs, such as the lock before the writes or the account deleted last, not every call in a row.

### Doubles

A double may not claim more than the database does. An in-memory port is `testing/InMemory<Port>.ts`, its contract is `testing/<Port>Contract.ts`, and both `testing/InMemory<Port>.test.ts` and `Sql<Port>.integration.test.ts` beside the adapter in `infrastructure/persistence/` run that contract. See `testing/MockExamAttemptRepositoryContract.ts`. A double holds only what its contract asks of it, and dies rather than keep a state the database would not keep. A double that has to answer later calls with what earlier ones wrote is such a port, unless one call only flips a single value. `Layer.mock` is for fixed answers, a note in a journal or such a flip; it dies on any other call of the port.

### test-files

The `test-files` repository test of `@inzpro/tools` ([source](../packages/tools/src/repository/test-files.ts)) fails when a file of `packages/backend`, `apps/api` or `apps/worker` has a function or a branch and lacks the test above, or when an in-memory port does not share its contract with its SQL adapter. A `*Statements.ts` file counts as tested when an adapter in the same `infrastructure/persistence/`, in any area directory of it, imports it, directly or through other statements, and has an integration test. In the same way, a part of a handler group (an area's `*Handlers`, and the request mapper or `*HandlerErrors` an area imports) counts as tested when the group's file that composes the areas has one. In a group that is not split, the mapper and the errors need their own tests.

Exempt are:

- a file with no function and no branch, such as a port, a model, an error, a constant or a table;
- composition, as long as it does not branch: a module's or workflow's `layers.ts` and `public.ts`; `layers.ts`, `http.ts`, `worker.ts`, `database.ts` and `telemetry.ts` of the backend; `runtime/email/PrintSignInCode.ts`; and `layers.ts`, `main.ts`, `migrate.ts`, `server.ts`, `status.ts` and `worker.ts` of the applications;
- `database/migrations/`, `seed/`, `testing/` and a module's `testing/`, except its `InMemory*` ports.

The list of composition files is in the test. A file gets on it only if it wires layers and starts processes and nothing else.

- A scenario test of a module sits in its `testing/` and reaches other modules only through `public.ts` and `layers.ts`. A fixture that needs the inside of another module goes in `src/testing/`.
- `testing/OnTestDatabase.ts` gives a service test the module's layers over the worker's database.
- `it.effect` runs on `TestClock`. Integration tests use the shared API of `testing/SharedApi.ts`, `integration(name, ...)`, which keeps the real clock for sleeps, pools and polling. Each Vitest worker builds it once, over its own copy of the seeded database, its own Redis database and its own bucket.
- `testing/BusinessClock.ts` sets the business time, which starts at the date of the seeded catalogue; `testing/TestMailbox.ts` reads the sign-in code of an address and can fail the next e-mail; `testing/TestVisitor.ts` signs a new visitor in and returns a typed client. The clock and the mailbox are reset before each test.
- A use case test that fixes the order of a transaction takes `makeJournal` from `testing/Journal.ts`: its `transaction` layer notes `begin` and then `commit` or `rollback`, and its `note` is what the module's doubles call. See [MarkNotificationReadCommand.test.ts](../packages/backend/src/modules/notifications/application/MarkNotificationReadCommand.test.ts).
- Replace a dependency with a layer. No `vi.mock`, `vi.spyOn`, stubbed globals or environment, or fake timers.
- Each test creates its own accounts and data. No `TRUNCATE`, no unfiltered `DELETE`, no dependence on order.
- Synchronize concurrent operations with `Deferred`, never with sleeps.
- Every test asserts. No `.only`; a `.skip` names its issue.

## Polish search

Use `public.polish` explicitly. PostgreSQL 19 resolves an unqualified
`polish` to the built-in Snowball configuration first. On local OrbStack
with PostgreSQL 19 Alpine and SJP 20261204, three fresh connections took
148, 182 and 148 ms for the first `to_tsvector('public.polish', 'budynku budynek oraz i w ściana sciana')`.
The increase in `sum(total_bytes)` from `pg_backend_memory_contexts` was
29.38 MiB per connection. Budget another 588 MiB per default pool of 20
if all connections search or index content. Size pools against available
database memory across all replicas.
