# Workspace architecture

How the monorepo is split into workspaces and how they may depend on each other. Read it before adding a package, moving shared code or changing dependencies.

Decisions live in [ADR-0012](adr/0012-modular-monolith-and-data-ownership.md) (modules and data ownership), [ADR-0015](adr/0015-monorepo-structure-toolchain-and-verification.md) (monorepo and verification), [ADR-0027](adr/0027-schema-ownership-and-module-layers.md) (schema ownership and module layers), [ADR-0037](adr/0037-target-backend-architecture.md) (target backend architecture). [backend.md](backend.md) holds the standards and module map of the backend. The table of [API modules](#api-modules) below says what each module owns. Each package README describes its own API, runtime and usage.

Application behaviour has its own documents:

- [frontend.md](frontend.md): routes, guards, page layout, back navigation and data loading of every frontend application.
- [platform.md](platform.md): the web platform's authentication, route guards and assignment selection.
- [written-study.md](written-study.md): written study sessions from preview to summary, including withdrawn questions.
- [oral-study.md](oral-study.md): the oral content model, its revision guards and the oral catalogue.
- [mock-exams.md](mock-exams.md): exam blueprints, the mock exam preview, starting an attempt and reading it.
- [rich-content.md](rich-content.md): the versioned rich content format, its validation and the web renderer.
- [background-jobs.md](background-jobs.md): durable background jobs, the worker process and its diagnosis.
- [mcp.md](mcp.md): the editorial MCP server, connecting AI clients and its operation.
- [deployment.md](deployment.md): images, CI/CD to staging and production through Dokploy, operator setup and backups.

## Packages

| Package         | Owns                                                                                                                        |
| --------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `backend`       | All backend code. `apps/api` and `apps/worker` run it ([backend.md](backend.md)).                                           |
| `api-contracts` | HTTP endpoints and every object that crosses HTTP: resources, requests, responses, pagination, errors.                      |
| `api-client`    | Effect actions generated from the contracts, the Promise adapter and HTTP transport composition.                            |
| `queries`       | Query keys and TanStack Query options over `api-client` actions.                                                            |
| `domain`        | Shared vocabulary: branded IDs, literal codes, value primitives and pure rules. No object schemas apart from page metadata. |
| `rich-content`  | The versioned rich content schema, its validation and the shared renderer fixtures.                                         |
| `utils`         | Environment-independent helpers, including Warsaw date helpers and exam-access labels.                                      |
| `browser-utils` | Browser APIs such as cookies and storage.                                                                                   |
| `react-utils`   | Shared hooks, QueryClient factories and React integrations, split into web and native subpaths.                             |
| `ui`            | Shared web UI on shadcn and ui-sdk, plus the design tokens in its theme.                                                    |
| `config`        | Public organization configuration: branding, contact details, locales.                                                      |
| `db`            | The PostgreSQL connection. SQL, persistence rules and migrations stay in `backend`.                                         |
| `redis`         | The Redis connection as a scoped Effect layer. Key layouts stay with the owning code.                                       |
| `email`         | React Email templates and the `EmailService`. The owning module decides when to send.                                       |
| `auth`          | The Better Auth instance as an Effect service. Endpoint mounting stays in `backend`.                                        |
| `auth-client`   | The shared Better Auth client and its Polish error messages.                                                                |
| `testing`       | Reusable test adapters, for tests only.                                                                                     |
| `tools`         | Development checks, including the Oxlint plugins, and their regression tests.                                               |

`mobile-ui` is reserved for native controls; it has dependency rules but no scaffold yet.

Environment variables, credentials and environment loading always stay in the application. A server-side QueryClient is created per request; a browser one may be reused.

## Dependencies and enforcement

[architecture-policy.ts](../packages/tools/src/oxlint/architecture-policy.ts) is the authoritative list of what each workspace and API module may import, and [source-role-policy.ts](../packages/tools/src/oxlint/source-role-policy.ts) of where each file role lives. The `architecture` and `conventions` Oxlint plugins enforce both; their diagnostics and regression tests are the reference.

Static checks cannot judge whether a model is declared independently of its DTO, authorization order, bounded SQL cardinality, module ownership or whether a query wrapper earns its place. Review covers those under ADR-0012 and CODING_STANDARDS.md.

## API modules

A module in `packages/backend/src/modules` has the layout of [backend.md](backend.md#inside-a-module): operations in `application/`, their ports in `application/ports/`, adapters in `infrastructure/`, registered in `layers.ts`. HTTP handlers call commands, queries and readers; job handlers call application operations. The process composition roots supply dependencies, and commands open transactions through `Transaction.run` from `packages/backend/src/runtime/database/Transaction.ts`.

What each business module owns. [architecture-policy.ts](../packages/tools/src/oxlint/architecture-policy.ts) lists what it may depend on (`backendModuleDependencies`, and `workflowDependencies` for a workflow), and lint keeps its layer folders and file roles. Job diagnostics and the health check belong to no module: they are in `runtime/jobs` ([background-jobs.md](background-jobs.md)) and `runtime/http`. A new module or dependency starts with its entry there and its row here.

| Module              | Owns                                                                                                                                                                                     |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `search`            | Owns the Polish search index. Content repositories call `SearchIndex` inside the owning transaction. Bulk seeds rebuild the index before commit.                                         |
| `content-catalogue` | The team's read side of learning content: question catalogue, revisions, path history. Writes nothing.                                                                                   |
| `editorial-work`    | The editorial work item queue: its lifecycle, history, fixes and reference checks (ADR-0029).                                                                                            |
| `gamification`      | Append-only XP ledger and its period projections, rewards, badges, the account streak with its bridges, and rankings.                                                                    |
| `identity`          | Mounts authentication, the session and login sessions, the account's name and privacy, profile visibility, user locks, and marking and removing accounts.                                |
| `learning`          | What both study modes share: session and round rules, review scheduling and the daily plan.                                                                                              |
| `learning-content`  | Shared material: written and oral questions, the team's question editing, the questions linked to a document, image uploads ([rich-content.md](rich-content.md#image-upload), ADR-0030). |
| `mock-exams`        | Exam blueprints and written mock exam attempts ([mock-exams.md](mock-exams.md)).                                                                                                         |
| `notifications`     | The in-app notification centre.                                                                                                                                                          |
| `oral-study`        | Oral learning, including the post-session mini-quiz, and its anonymous statistics ([oral-study.md](oral-study.md)).                                                                      |
| `preparation`       | A learner's paths, goals, dates, access to learning on a path, and the personal checklist and process guide (ADR-0024).                                                                  |
| `public-profile`    | The public profile read.                                                                                                                                                                 |
| `qualifications`    | Paths, specializations, exam sessions, chambers and their contacts, and the official process stages, dates and checklist items.                                                          |
| `sources`           | Official documents, editions, their files and sections, and the ELI import and builds.                                                                                                   |
| `staff`             | Team roles, permissions, access history and the staff activity log (ADR-0028).                                                                                                           |
| `submissions`       | What learners send in: question reports, recalled exam questions, app reports, exam feedback (ADR-0009).                                                                                 |
| `written-study`     | Written learning, its review evidence and anonymous statistics ([written-study.md](written-study.md)).                                                                                   |

A workflow in `packages/backend/src/workflows` coordinates modules and owns no business data of theirs. No module and no other workflow imports it.

| Workflow                | Coordinates                                                                            |
| ----------------------- | -------------------------------------------------------------------------------------- |
| `account-deletion`      | The deletion request and the cleanup of an account.                                    |
| `chamber-data-checks`   | The hourly-offered daily check that opens work items for stale chamber data.           |
| `editorial-publishing`  | Question creation, draft opening and publication with work items (ADR-0029, ADR-0030). |
| `material-updates`      | The daily MaterialUpdate job and its notice pages (ADR-0021).                          |
| `path-reset`            | The explicit PathReset command and the deletion of private path state.                 |
| `source-editorial`      | ELI build reviews and the reference checks triggered by an edition change.             |
| `submission-processing` | Learner submissions and work item intake in one transaction.                           |

`packages/backend/src/database` sits outside the modules and holds only the table and view definitions that every module's PostgreSQL adapter shares (ADR-0035), in `database/tables`, and the migrations, in `database/migrations`. The code that runs them, such as `Transaction`, the pagination helpers and the migrator, is in `packages/backend/src/runtime/database`.

Rules that no single module shows:

- **One learning action, one transaction.** Each study mode owns its writes. A command opens one transaction through `Transaction` (`packages/backend/src/runtime/database/Transaction.ts`), so review evidence, XP, badges, streak and notifications written by other modules commit or roll back with the answer (ADR-0012).
- **Mock exam answers count once.** `mock-exams` records the final answers of a finished attempt as written learning events through `written-study`; draft answers never count.
- **Reading is not learning.** Opening question details records no learning event, review evidence, XP, streak, daily plan progress or coverage.
- **Lock order.** A command that answers, creates, settles or ends learning work on a path takes `lockUser` first. One that only changes a mock exam attempt in progress (a draft, a flag, pause or resume) takes a shared lock on the assignment row before locking the attempt. A note or a favourite is one statement and takes no lock. PathReset takes `lockUser`, locks the assignment row for update and requires the assignment version the client saw; assignment writes and resets advance it, so a repeated or stale reset is refused. Notification delivery takes a key share lock on each recipient's account until its transaction ends. Account cleanup locks the account for update, so it cannot delete a recipient in between. Before that lock it takes the staff access lock, which every staff change takes first: a change that updates a row twice has Postgres lock the users the row names, so it could wait for the account while deleting the account waits for the row. A question report may update a work item without the staff access lock only because it updates that row once, so the assignee foreign key is not rechecked. `lockUser` is `FOR NO KEY UPDATE`, which a key share lock does not conflict with, so delivery does not wait for a learning action. The development seed writes XP directly and takes no account lock. A submission's row is always locked before any of its redactions: redacting and restoring a field lock the row that holds the text, moving a source and merging items apply the submission outcomes before they move the redactions, and account cleanup locks every row of the author before it lists the remaining texts and purges the originals. A recalled question's text lives on the question's row and its status on the set, and cleanup locks both. Whoever locks several submissions takes them by kind (question reports, then recalled question sets, then app reports) and by id within a kind: a task holds several kinds at once, and its status change, merge and account cleanup must not take them in different orders. Cleanup also rewrites every app report whose address path holds the account's id, so it takes those in the same pass by id as the author's own. Every command that locks or changes an existing app report takes the staff access lock first, so these rows of other authors add no waiting cycle; a new report is an insert that holds nothing cleanup waits for.
- **What a path reset keeps.** XP, streak, notes, favourites, anonymous statistics, submissions, exam feedback and notifications.
- **New tables with private data.** A table with `user_id` and `qualification_path_id` is deleted by path reset or deliberately kept, and every table referencing a user is deleted or anonymized by account cleanup. Inventory tests fail otherwise. Cleanup and path reset both call each owner's account data service.
- **Anonymous statistics** (ADR-0023) have no user column or foreign key to private data, are updated in the answer transaction and survive resets and account deletion.
- **Pending deletion.** The deletion request ends every session, then marks the user and offers the cleanup job in one transaction, and ends the sessions once more after the commit. The cleanup ends them again before it removes anything, and it removes the account only after that succeeded. The `account-deletion` workflow in `packages/backend/src/workflows` owns the request and the cleanup. Such a user cannot get a sign-in code or a session, and rankings, public profiles and notifications skip them.
- **Drafts and work items.** Commands in `editorial-publishing` call the learning content and work item services inside one editing transaction. Work items own the links, history and prepared fixes. The queue read side uses the learning content reader for question previews. Only one question issue can be active per identity. Publishing a revision that a work item opened records it on every active item about the question and offers to close the item that opened it. It takes the advisory locks of all those items' targets before any of their rows, the order a question report locks in.
- **Staff access.** The role is a `users` column that Better Auth does not know about, and `StaffAccess` reads it from the database. A staff endpoint sits behind `Authentication` alone, so its command or query checks the permission; route guards and navigation only hide pages. Access changes take one advisory lock, so two concurrent changes cannot remove the last admin.
- **Profile names** change only through `identity`. Better Auth's `/update-user` route stays disabled so names cannot bypass validation.
- **Time.** Business days are Europe/Warsaw days computed from the API clock.
- **Document storage.** The browser reads PDFs straight from the bucket, so the bucket allows cross-origin GET from the platform. Download addresses are issued only when the edition's download flag allows it (ADR-0020).

## Bootstrap migrations

Bootstrap migrations define final tables, columns, indexes and constraints directly, in one file per owner ([backend.md](backend.md#persistence)) ordered so that a foreign key points at an earlier file or at its own. The migrator never reapplies a file, so after a change to one a local database is recreated with `pnpm --filter @inzpro/backend db:reset`. An `ALTER TABLE` is the narrow exception for a cycle of foreign keys: inside one owner, such as a current revision or a mock exam question's selected option, and for keys between owners, which the later file adds: the recalled question set of an oral regional link, and the mock exam attempt and question of a written learning event, which are removed with them. Bootstrap changes do not build a history of column additions or table reshaping. This policy does not govern later migrations of released databases with retained data.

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
