# Workspace architecture

How the monorepo is split into workspaces and how they may depend on each other. Read it before adding a package, moving shared code or changing dependencies.

Decisions live in [ADR-0012](adr/0012-modular-monolith-and-data-ownership.md) (modules and data ownership), [ADR-0015](adr/0015-monorepo-structure-toolchain-and-verification.md) (monorepo and verification), [ADR-0027](adr/0027-schema-ownership-and-module-layers.md) (schema ownership and module layers), [ADR-0036](adr/0036-effect-service-composition.md) (Effect services and composition) and [ADR-0037](adr/0037-target-backend-architecture.md) (target backend architecture). [backend.md](backend.md) holds the standards and module map of the rewritten backend; the API modules below are those not yet rewritten. Each package README describes its own API, runtime and usage.

Application behaviour has its own documents:

- [frontend.md](frontend.md): routes, guards, page layout, back navigation and data loading of every frontend application.
- [platform.md](platform.md): the web platform's authentication, route guards and assignment selection.
- [written-study.md](written-study.md): written study sessions from preview to summary, including withdrawn questions.
- [oral-study.md](oral-study.md): the oral content model, its revision guards and the oral catalogue.
- [mock-exams.md](mock-exams.md): exam blueprints, the mock exam preview, starting an attempt and reading it.
- [rich-content.md](rich-content.md): the versioned rich content format, its validation and the web renderer.
- [background-jobs.md](background-jobs.md): durable background jobs, the worker process and its diagnosis.
- [deployment.md](deployment.md): images, CI/CD to staging and production through Dokploy, operator setup and backups.

## Packages

| Package         | Owns                                                                                                   |
| --------------- | ------------------------------------------------------------------------------------------------------ |
| `backend`       | All backend code. `apps/api` and `apps/worker` run it ([backend.md](backend.md)).                      |
| `api-contracts` | HTTP endpoints and every object that crosses HTTP: resources, requests, responses, pagination, errors. |
| `api-client`    | Effect actions generated from the contracts, the Promise adapter and HTTP transport composition.       |
| `queries`       | Query keys and TanStack Query options over `api-client` actions.                                       |
| `domain`        | Shared vocabulary: branded IDs, literal codes, value primitives and pure rules. No object schemas.     |
| `rich-content`  | The versioned rich content schema, its validation and the shared renderer fixtures.                    |
| `utils`         | Environment-independent helpers, including Warsaw date helpers and exam-access labels.                 |
| `browser-utils` | Browser APIs such as cookies and storage.                                                              |
| `react-utils`   | Shared hooks, QueryClient factories and React integrations, split into web and native subpaths.        |
| `ui`            | Shared web UI on shadcn and ui-sdk, plus the design tokens in its theme.                               |
| `config`        | Public organization configuration: branding, contact details, locales.                                 |
| `db`            | The PostgreSQL connection. SQL, persistence rules and migrations stay in `backend`.                    |
| `redis`         | The Redis connection as a scoped Effect layer. Key layouts stay with the owning code.                  |
| `email`         | React Email templates and the `EmailService`. The owning module decides when to send.                  |
| `auth`          | The Better Auth instance as an Effect service. Endpoint mounting stays in `backend`.                   |
| `auth-client`   | The shared Better Auth client and its Polish error messages.                                           |
| `testing`       | Reusable test adapters, for tests only.                                                                |
| `tools`         | Development checks, including the Oxlint plugins, and their regression tests.                          |

`mobile-ui` is reserved for native controls; it has dependency rules but no scaffold yet.

Environment variables, credentials and environment loading always stay in the application. A server-side QueryClient is created per request; a browser one may be reused.

## Dependencies and enforcement

[architecture-policy.ts](../packages/tools/src/oxlint/architecture-policy.ts) is the authoritative list of what each workspace and API module may import, and [source-role-policy.ts](../packages/tools/src/oxlint/source-role-policy.ts) of where each file role lives. The `architecture` and `conventions` Oxlint plugins enforce both; their diagnostics and regression tests are the reference.

Static checks cannot judge whether a model is declared independently of its DTO, authorization order, bounded SQL cardinality, module ownership or whether a query wrapper earns its place. Review covers those under ADR-0012 and CODING_STANDARDS.md.

## API modules

A module in `packages/backend/src/modules` declares its services, readers and repositories in `application/`, implements adapters in `infrastructure/` and registers its implementations in `layers.ts`. The process composition roots supply dependencies. Commands open transactions through `Transaction.run` from `packages/backend/src/database/Transaction.ts`. HTTP handlers and jobs invoke commands. See [ADR-0036](adr/0036-effect-service-composition.md).

What each business module owns. [architecture-policy.ts](../packages/tools/src/oxlint/architecture-policy.ts) lists what it may depend on (`apiModuleDependencies`), and lint keeps its layer folders and file roles. A new module or dependency starts with its entry there and its row here.

| Module                  | Owns                                                                                                                                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `account-deletion`      | Account deletion: the request and the cleanup job (ADR-0023).                                                                                                                                     |
| `background-jobs`       | Job diagnostics and pending-state lookups ([background-jobs.md](background-jobs.md)).                                                                                                             |
| `content-catalogue`     | The team's read side of learning content: question catalogue, revisions, path history. Writes nothing.                                                                                            |
| `daily-plan`            | Pure daily plan rules and model shared by both study modes. Each mode keeps its own plan table and counting.                                                                                      |
| `exam-calendar`         | Official exam sessions.                                                                                                                                                                           |
| `health`                | Health checks.                                                                                                                                                                                    |
| `identity`              | Mounts authentication and adds role and permissions to the session.                                                                                                                               |
| `learning`              | Session rules, review scheduling and models shared by both study modes.                                                                                                                           |
| `learning-content`      | Shared material: written and oral questions, the team's question editing, sources and document editions, PDF packages, image uploads ([rich-content.md](rich-content.md#image-upload), ADR-0030). |
| `learning-xp`           | Append-only XP ledger, its period projections, one-off rewards and badges.                                                                                                                        |
| `material-updates`      | The daily MaterialUpdate job and its notice pages (ADR-0021).                                                                                                                                     |
| `mock-exams`            | Exam blueprints and written mock exam attempts ([mock-exams.md](mock-exams.md)).                                                                                                                  |
| `notifications`         | The in-app notification centre.                                                                                                                                                                   |
| `oral-study`            | Oral learning, including the post-session mini-quiz, and its anonymous statistics ([oral-study.md](oral-study.md)).                                                                               |
| `path-reset`            | The explicit PathReset command and the deletion of private path state.                                                                                                                            |
| `preparation`           | Assignments, exam access and goals.                                                                                                                                                               |
| `profiles`              | Profile name, privacy setting and the public profile read.                                                                                                                                        |
| `qualification-paths`   | Shared path catalogue.                                                                                                                                                                            |
| `qualification-process` | Qualification process schedule, guide and personal checklist (ADR-0024).                                                                                                                          |
| `rankings`              | Ranking read model over the XP projections.                                                                                                                                                       |
| `staff`                 | Team roles, permissions, access history and the staff activity log (ADR-0028).                                                                                                                    |
| `streak`                | Daily answer count, account streak and streak bridges.                                                                                                                                            |
| `source-editorial`      | Coordinates ELI build reviews and the reference checks triggered by an edition change.                                                                                                            |
| `submission-processing` | Coordinates learner submissions and work item intake in one transaction. Owns the Submissions HTTP group.                                                                                         |
| `submissions`           | What learners send in: question reports, recalled exam questions, app reports, exam feedback (ADR-0009).                                                                                          |
| `work-drafts`           | Coordinates question creation, draft opening and publication with work items (ADR-0029, ADR-0030).                                                                                                |
| `work-items`            | The editorial work item queue (ADR-0029).                                                                                                                                                         |
| `written-study`         | Written learning, its review evidence and anonymous statistics ([written-study.md](written-study.md)).                                                                                            |

`packages/backend/src/database` sits outside the modules: the table and view definitions that every module's PostgreSQL adapter shares (ADR-0035), and the migrations in `database/migrations`.

Rules that no single module shows:

- **One learning action, one transaction.** Each study mode owns its writes. A command opens one transaction through `Transaction` (`packages/backend/src/database/Transaction.ts`), so review evidence, XP, badges, streak and notifications written by other modules commit or roll back with the answer (ADR-0012).
- **Mock exam answers count once.** `mock-exams` records the final answers of a finished attempt as written learning events through `written-study`; draft answers never count.
- **Reading is not learning.** Opening question details records no learning event, review evidence, XP, streak, daily plan progress or coverage.
- **Lock order.** Every learning command on a path takes `lockUser`, except mock exam draft writes, which take a shared lock on the assignment row before locking their attempt. PathReset takes `lockUser`, locks the assignment row for update and requires the assignment version the client saw; assignment writes and resets advance it, so a repeated or stale reset is refused. Attaching a document or oral category to a path appends it under an exclusive lock on the path. Notification delivery takes a key share lock on each recipient's account until its transaction ends, so cleanup cannot delete a recipient in between, and delivery waits while another transaction holds `lockUser` on one.
- **What a path reset keeps.** XP, streak, notes, favourites, anonymous statistics, submissions, exam feedback and notifications.
- **New tables with private data.** A table with `user_id` and `qualification_path_id` is deleted by path reset or deliberately kept, and every table referencing a user is deleted or anonymized by account cleanup. Inventory tests fail otherwise. Cleanup reuses the `path-reset` deletions.
- **Anonymous statistics** (ADR-0023) have no user column or foreign key to private data, are updated in the answer transaction and survive resets and account deletion.
- **Pending deletion.** The deletion request marks the user, offers the cleanup job and revokes every session in one transaction. Such a user cannot get a sign-in code or a session, and rankings, public profiles and notifications skip them.
- **Drafts and work items.** Commands in `work-drafts` call the learning content and work item services inside one editing transaction. Work items own the links, history and resolving revisions. The queue read side uses the learning content reader for question previews. Only one question issue can be active per identity. Publication uses the latest link to an active issue.
- **Staff access.** The role is a `users` column that Better Auth does not know about, and every policy reads it from the database. A staff endpoint sits behind `Authentication` alone, so its command or query checks the permission; route guards and navigation only hide pages. Access changes take one advisory lock, so two concurrent changes cannot remove the last admin.
- **Profile names** change only through `profiles`. Better Auth's `/update-user` route stays disabled so names cannot bypass validation.
- **Time.** Business days are Europe/Warsaw days computed from the API clock.
- **Document storage.** The browser reads PDFs straight from the bucket, so the bucket allows cross-origin GET from the platform. Download addresses are issued only when the edition's download flag allows it (ADR-0020).

## Bootstrap migrations

Bootstrap migrations define final tables, columns, indexes and constraints directly, in one file per owner ([backend.md](backend.md#persistence)) ordered so that a foreign key points at an earlier file or at its own. The migrator never reapplies a file, so after a change to one a local database is recreated with `pnpm db:reset`. An `ALTER TABLE` is the narrow exception for a cycle of foreign keys: inside one owner, such as a current revision or a mock exam question's selected option, and for the one key between owners, the recalled question set of an oral regional link, which the later file adds. No key points from a table to a module that depends on its owner: a written learning event records its mock exam answer without one. Bootstrap changes do not build a history of column additions or table reshaping. This policy does not govern later migrations of released databases with retained data.

The job table is owned by Effect's queue store and migrated together with these files ([background-jobs.md](background-jobs.md#the-job-table-belongs-to-effect)). The first migration owns the shared `set_updated_at` trigger function.

## URLs

Canonical page URLs have exactly one trailing slash, the root included, and drop search parameters and fragments. Asset and API paths keep their own form.

## Adding a frontend application

1. Take the shape of `apps/platform`; [frontend.md](frontend.md) and the frontend sections of [CODING_STANDARDS.md](../CODING_STANDARDS.md) apply as written.
2. Add its entry to the architecture policy. The other lint rules match every application under `apps/`.
3. Add its end-to-end project in `apps/e2e` and its build and deployment in CI.

## Adding or changing a package

1. Start reusable code in its owning application until its consumers and interface are clear.
2. Give a new package one responsibility from the table above, or add a row for a new one.
3. Add its entry to the architecture policy and a regression case for every new restriction or exception.
4. Write its README: purpose, runtime, what it excludes and an import example. Link to the policy rather than listing dependencies.
5. Run the architecture tests and `pnpm check`. A change to a significant decision also updates its ADR.
