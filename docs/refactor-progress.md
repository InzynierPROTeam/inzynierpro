# Backend refactor progress

Temporary index of the architecture refactor: what was decided and where the work stands. It is deleted before the final merge to `dev`; lasting rules move to [architecture.md](architecture.md), [backend.md](backend.md), [CODING_STANDARDS.md](../CODING_STANDARDS.md) and the ADRs.

## Destination

One merge of `refactor/architecture-vnext` to `dev` that leaves the backend in `packages/backend`, run by a thin `apps/api` and a thin `apps/worker`, organized into the modules and workflows below, with new tests and lint rules that enforce the structure.

## Decisions

1. **Better, not identical.** Technical defects, contracts, queries, performance and dead code are improved on the way. Product rules (XP, reviews, exam rules, anything a user sees) change only after the owner agrees.
2. **No existing data.** Nothing is deployed, so there is no upgrade path for old rows, queued jobs or running versions. The migrations are rewritten as one clean set ordered by module. Local databases are recreated.
3. **`dev` is frozen** until the final merge.
4. **PascalCase** file names and `SubmitAnswerCommand.execute` style apply to `packages/backend`, `apps/api` and `apps/worker` only. Every other workspace keeps kebab-case.
5. **Backend tests are written from scratch** with `@effect/vitest`. The old HTTP tests run against the new code as a temporary check and are deleted once their module has new ones; only what they need to run is edited. E2E, frontend and lint rule tests stay and are updated.
6. **Deciders** are used where a model has a complex lifecycle: study sessions, mock exam attempts, work items and the editorial workflow. Simple operations do not get one. Events are not stored as a general event log.
7. **One public entry per module**, `public.ts`. A module's `http/` is private except its `Shared*ResponseMapper.ts` files ([Shared response mappers](backend.md#shared-response-mappers)):
   - infrastructure failures are logged and turned into HTTP 500 in one shared place at the HTTP boundary;
   - a contract error carries its own `type` and `message`, so a handler writes `new PathAccessDenied()`;
   - the endpoint's owner maps its response. A larger shared shape is a read model exported by its owner's `public.ts`.
8. **`learning-content` may use `sources`, never the reverse.** File storage is a shared mechanism in `runtime/storage`. The permission check with its activity record belongs to `staff`.
9. **V1 is a product reference** for the backend, not a guide to its shape or names. The rule stays for the frontend.
10. **Lint** covers every convention that can be checked reliably. Review covers the rest.

## Product decisions

Agreed by the owner on 2026-12-22. The step that implements a decision updates the ADR named here.

- Exam answers follow ADR-0010: a question earns XP once per study day and study kind, however many exams contain it.
- The exam flag is saved without a version, so it cannot make an answer stale (changes ADR-0004).
- Rewards of an exam that ran out of time are stored with the attempt and shown with its result.
- An exam answer counts at the time it was given, even when the exam is finished later. A wrong one still returns the question for review if it was studied in the meantime (ADR-0005).
- The staff role stays in `users.role` (ADR-0028).
- Failed background jobs are not deleted. How long to keep them is an open question, marked with a `TODO` where the worker configures cleanup.

Agreed by the owner on 2026-12-23:

- Tests follow sections 73-85 of the owner's design in full. Rules and deciders, commands and queries, repositories and readers, HTTP handlers and jobs each have a test file of their own beside them. Rules and deciders include property and golden tests. Commands and queries use test Layers, plus database scenarios where there are transactions or concurrency. Repositories and readers run against the real database. A test double passes the same contract tests as the real SQL. Lint enforces that the test exists and exempts only logic-free files (ports, `layers.ts`, `public.ts`). Scenario tests stay as an addition.
- `http/SharedResponseMapper.ts` replaces `responses.ts`.
- Streak bridges stay as they are for now: answers of an exam finished late count on the earlier day, but a bridge already spent is not returned. Revisit when rewriting `gamification`.
- The limit of 30 submission attempts a minute stays.
- The Docker images keep `npm install --global pnpm@latest turbo@latest`, an earlier deliberate decision of the owner. pnpm and Turbo are not pinned there.
- Step 5.5 rewrites the whole reference set at once: `staff`, `learning` with `daily-plan`, `written-study`, `account-deletion`, and the slice of `sources` that uploads a source PDF and calls ELI. This is not approval for step 6.
- A round completed by withdrawing a question grants its reward with the next regular answer. The quiz stays as it is.
- A favourites session takes the most recently added favourites first in both study modes, also when the learner asks for fewer than are marked. This changes ADR-0002; the oral mode changes to match the written one.

Agreed by the owner on 2026-12-25:

- A submission detached from a work item stays visible on that item, marked as detached and read-only apart from redaction of its free text (ADR-0029).
- When a deleted account leaves text it typed into submissions, one personal data check in the editorial queue lists those submissions for redaction or confirmation (ADR-0023, ADR-0029).
- Session summaries show no earned XP, because the learner sees it right after each answer. The written mode gets none, the oral summary (`OralSessionResultCard`) loses it, and the API field goes if nothing else uses it. The animations after an answer and the mock exam result stay.
- After step 5.5: the account deletion session case below stays unchanged until step 7; the review state schema is fixed in step 6c for both study modes together; step 6g reviews the frontend against the new backend before step 7.
- After the full review of the skeleton (2026-12-24): step 5.6 hardens the skeleton, and step 6 (6a to 6g) follows it at once, without a further confirmation. The pull request to `dev` still waits for the owner's review.
- A question withdrawn after a session ended does not change that session's results, in the oral mode as in the written one.
- The daily plan badge earned by lowering the target below the answered count stays.
- `dev` and `refactor/architecture-vnext` require green checks, for administrators too, without required approvals. `dev` requires `check`, the only check that runs on every pull request to it; the refactor branch requires every job of the full CI.
- The bootstrap of the first administrator does not open while the only administrator is waiting for deletion, as before the rewrite of `staff`. Account cleanup also removes the unused sign-in code row that names the e-mail. Confirming an uploaded PDF stays as it is.

## Step 6a: `qualifications`

- `qualification-paths`, `exam-calendar` and the official half of `qualification-process` are one module. It exports `QualificationPaths`, `ExamCalendar`, `ExamSelection` (lock and check in one operation, apart from `ExamCalendar` so that queries stay read-only), `ChamberContacts` and `OfficialProcess`.
- The session selection rule is `SessionSelectionPolicy`; the clock is read by the application, not by an adapter.
- Writes only tests used (sessions, contacts, stages) are fixtures in `packages/backend/src/testing`. The catalogue has no writes of its own until the admin editing of #233.
- A goal change that keeps the session no longer locks the session row, as nothing is checked then.
- The seed gives each checklist item the source of its process stage and the catalogue check date. Content review should confirm both before #233 shows them.
- The audit's confirmed bugs all belong to other modules.

## Step 6b: `preparation`

- `preparation` is rewritten and off `legacyModules`, with tests written from scratch. The learner's checklist and process guide moved in from `qualification-process`, which is gone. The endpoints and their contracts are unchanged.
- It exports `PreparationAccess` (`require`), `LearnerPaths` (active paths), `PathAssignments` (assignment lock and version) and `PreparationAccountData` (what account deletion and PathReset remove).
- Triggers keep a learner's exam session and district chamber inside the general chamber of the path. The general chamber of a district chamber, exam session and specialization and the specialization of a path cannot change. `access_scope` on an exam goal is now `access_scope_at_change`; the API field keeps its name.
- A request that moves a goal to another session and repeats the old oral date stores no date. The platform already sends none. Sent again with the same version, it counts as unchanged.
- The audit's confirmed bugs all belong to other modules.

## Step 6b: `sources`

- Official documents, editions, their files and sections, the ELI import and the builds are in `sources`; the temporary exception and the `learning-content` dependency on the ELI client are gone. The question endpoints under `/sources` form the `LinkedQuestions` contract group in `learning-content`, on unchanged paths.
- Other modules use `ReferenceDocuments`, `EditionPublication`, `EditionComparisons`, `EditionReviews`, `EliImportLoading` and `EliImportStoring`. `source-editorial` owns the handling of the ELI build job, as it also registers the review.
- An ELI build records its actor, its creation time and why it failed. Its warnings and instructions are rows.
- Fixed bugs from the audit: an imported document takes a numbered code when the plain one is taken; every commencement exception of a line is read, not only the first; relocations follow renamed targets and the editions they were recorded against, drafts included.

## Step 6b: `learning-content`

- `learning-content` is rewritten and off `legacyModules`, with tests written from scratch. It decides the lifecycle of questions and knowledge checks, their editing, the questions linked to a document and image uploads. Creating, opening and publishing a question draft stays with `work-drafts`, which calls `WrittenQuestionDrafts` and `OralQuestionDrafts`.
- The other question editing endpoints form the `WrittenQuestionEditing` and `OralQuestionEditing` contract groups. Their paths are unchanged, and so is every other contract.
- Other modules use `WrittenQuestionDrafts`, `OralQuestionDrafts`, `PublishedQuestionRevisions`, `EditorialQuestions` and `QuestionReferencesService`.
- A regional link that repeats a question, chamber and source is now refused by the database too. An oral draft has no `change_kind` until it is published. The editorial search matches the question text only, and an identifier regardless of letter case. Deleting a recalled set keeps its regional links without a set, and deletes a link that would then repeat another.

## Step 6d: `submissions`, `editorial-work`

- Both modules are rewritten and off `legacyModules`, with tests written from scratch. `work-items` is gone. `WorkItemDecider` decides the lifecycle of a work item.
- What needs both modules (intake, statuses that follow the item, moving, merging and redaction) is in `submission-processing`, edition reviews and reference checks in `source-editorial`, drafts in `work-drafts`.
- `submissions` exports `SubmissionIntake`, `SubmissionOutcomes`, `SubmissionRedactions`, `SubmissionsForEditors` and `SubmissionsAccountData`. `editorial-work` exports `WorkIntake`, `WorkItems`, `WorkItemSources`, `ReferenceChecks`, `ReferenceCheckRecords`, `EditionReviewItems` and `EditionReviewWork`.
- The contract groups `SubmissionIntake`, `WorkSubmissions` and `WorkReviews` are split off `Submissions` and `WorkItems`. Their paths are unchanged.
- An app report and a recalled question set carry a client `submissionId`. A resend returns the stored submission; the same ID with other content is refused (`SubmissionIdReused`).
- A worker sweeps expired originals every hour (`redaction-purges`), in place of one delayed job per redaction.
- Fixed bugs from the audit: a reopening that a newer open report blocks is a conflict, not a 500; a merge keeps the prepared fix; a moved report brings its question to the item; an expired original cannot stay stored forever; a saved recalled set is not answered with an error.

## Step 6e: `public-profile`, `content-catalogue`

- `public-profile` replaces `profiles`, and it and `content-catalogue` are off `legacyModules`, with tests written from scratch. Both only read, export no `public.ts`, and keep their endpoints and contracts.
- `content-catalogue` has one query per endpoint, each asking `StaffAccess` for a content permission, and four reader ports: written, oral, knowledge checks and reference material. Its statements read the tables of other owners, listed in `crossOwnerReads`.
- The body of a question in the oral list, and its search, use the stored plain text. A phrase split by formatting is now found, and the listed text no longer gains a space where formatting changes.

## Step 6f: workflows

- `editorial-publishing`, `source-editorial`, `submission-processing`, `material-updates`, `path-reset` and `account-deletion` are in `packages/backend/src/workflows`, with tests written from scratch. `work-drafts` is gone. With step 6e, `legacyModules` is empty. Endpoints and their contracts are unchanged.
- `editorial-publishing` has no decider of its own: publishing is not a separate lifecycle. `QuestionLifecycleDecider` and `KnowledgeCheckDecider` in `learning-content` are the editorial workflow of decision 6, `WorkItemDecider` decides the work item, and the workflow composes them in one transaction.
- A question report and a recalled question set check access to the path inside their transaction, after the user lock, and only then read the question or the exam context.
- Fixed: two material update runs at once reported the same changes twice. A run now locks the path before it looks for the last window.
- An account cleanup that did not finish is offered again once a day, one job for each account and Warsaw day, for accounts marked for more than an hour (`account-cleanup-recoveries`).
- The recovery of edition reviews at worker start is removed: a build records its edition only in the transaction that registers the review.
- `account-deletion` and `path-reset` call each owner's account data service; `path-reset` is no longer a dependency of another unit.

## Way of working

- Each step has its own branch and pull request into `refactor/architecture-vnext`. Dependent steps are stacked, independent modules are not.
- An agent other than the author reviews each step. It is merged when the review has no open findings and the tests pass.
- At most three agents write code at once, each in its own worktree with its own test services.
- Agents working in parallel run focused tests with `VITEST_MAX_WORKERS=4`. The E2E suite runs alone: next to another full suite its slowest tests exceed their time limits.
- A module is audited before it is rewritten.
- The owner reviews twice: after the pilots, and before the final pull request to `dev`, which the owner merges.

## Baseline

Commit `6c520b06`: `pnpm test` passes, with 1099 API tests in 146 files. 110 of 111 E2E tests pass; the knowledge check test at 1280 px was flaky, because it looked for one dialog while a second was closing.

## Open items

- **Step 6b, `sources`, product questions:** whether the page count check of a consolidation should apply to the package list, and whether the addresses of a relocation are checked against the sections of the two editions.
- **Step 6b, `learning-content`, open product questions:** the owner keeps today's behaviour until decided. Only the current revision of a written question or a knowledge check can be withdrawn, so an older published one cannot. A draft verified against an edition can be published after that edition was replaced. After a withdrawal, a cosmetic change publishes a revision that keeps the substantive revision of the withdrawn one. A reference of the `topic` kind can be marked essential. Publishing a question that fixes several work items resolves only the one it was opened from. A written question can be published without an explanation.
- **Step 6d, `editorial-work`, open product questions:** the owner keeps today's behaviour until decided. The reason for dismissing a task without submissions, or for closing a reference check, is not stored. A report about a question whose item was merged into a task opens a new issue, and a task cannot start a fix. A detached submission is no longer shown to editors. One recalled item can be developed into more than one question.
- **Step 6, study modules:** they can read `available_written_questions` and `available_oral_questions` in place of repeating their conditions.
- **Step 6b, streak bridges, open product questions:** the owner keeps today's behaviour until decided. A bridge already spent is not returned when a late exam fills the missed day. A seven-day bridge is not granted when a late exam completes the seventh day after later days already counted.
- **Open product question, `preparation`:** an unpublished checklist item is hidden and cannot be ticked, and its tick is not carried to the next checklist, so it is lost even if the item is published again.
- **Step 6, jobs:** a rewritten module chooses for each of its queues whether the ID of a failed job can be offered again (`deduplicate`) and how many jobs run at once; every queue still runs one.
- **Step 7, legacy machinery:** `legacyModules` and `apiModuleDependencies` are empty. Remove them with the lint rules, exemptions and documentation that apply only to legacy modules.
- **Step 7, table definitions:** `testing/legacy/TableDefinitions.test.ts` is the only comparison of `database/tables` with the migrated database ([ADR-0035](adr/0035-sql-through-typed-table-definitions.md)). Move it, with the catalogue statements it reads, out of `testing/legacy/` before the old tests are removed. It names each table file, so a new owner file is added to it.
- **Step 7, account deletion and sessions:** a sign-in that happens while the account is being deleted keeps its session if the server or Redis also fails before sessions are ended the second time. Two ways to close it: the worker gets Redis and the sign-in configuration and the cleanup job ends the sessions again (a deployment change), or every authenticated request checks the account in the database (one more query per request). Nothing changes until then.
- **Step 7, branch protection:** `dev` cannot require the full CI until that workflow is on it; add it to the required checks for the final pull request.
- **Step 7, job queue:** `testing/legacy/JobQueue.test.ts` alone covers retries, restarts and a killed worker ([background-jobs.md](background-jobs.md)); keep that coverage when the old tests are removed.
- **Step 6g, frontend review:** checks the whole frontend against the new backend, even where a module step already changed it: API contracts and HTTP handlers, the API client, queries and query keys, cache invalidation and optimistic updates, error handling, `platform` and `admin` in the browser at 375 px and desktop width, and the E2E tests.
- **Step 6, tests:** the old HTTP tests still start an API each. New tests use [the shared one](backend.md#tests).

### Schema fixes left to the module steps

The clean migrations keep the shape the old modules read. The step that rewrites an owner edits its migration file and ticks its line off.

- **Step 6a, `qualifications` (done):** `checklist_items` get `published`, `source_url` and `checked_at`.
- **Step 6b, `preparation` (done):** a learner's exam session and district chamber belong to the general chamber of the path; the copied scope of an exam goal gets a name that says it is history.
- ~~**Step 6b, `gamification`:** study days as `date`.~~ Done, and `xp_events` keeps `recorded_at`, the time an award was recorded, in place of `created_at`.
- **Step 6b, `sources` (done):** one official file belongs to one edition; `eli_builds` get `created_at`, the actor and the failure reason; build warnings and changes move from the JSON report to tables.
- **Step 6b, `learning-content` (done):** regional links unique with `NULLS NOT DISTINCT` and without `recorded_at`; an oral draft may have an empty `change_kind`; a plain text column for search; views `question_revision_contents`, `available_written_questions`, `available_oral_questions` and `available_knowledge_checks`.
- ~~**Step 6c, `written-study` and `oral-study`:** review states without the event, quiz and position columns; `rules_version` on learning events.~~ Done, for both modes together.
- **Step 6d, `submissions` (done):** a client submission id, unique per author; the location of a report is cleared together with its author.
- **Step 6d, `editorial-work` (done):** the question id on the item, with a partial unique index for one active question issue; drop `resolving_revision_id`, which `work_item_fixes` replaces.

## Step 6 so far

- **6a, `identity`:** rewritten and off `legacyModules`, with tests written from scratch. The account settings, privacy and the visibility rule moved in from `profiles`, and the settings endpoints form the `ProfileSettings` contract group on unchanged paths. `UserLockService` is now `UserLocks`. The lint rule on running effects covers `packages/auth`, except its bridge file.
- **6b, `gamification`:** replaces `learning-xp`, `streak` and `rankings`, with tests written from scratch. Study modules, mock exams and submissions report one learning activity to `LearningRewards`, which alone decides amounts, award keys, limits, badges, bridges and their order. The XP, streak and ranking reads each come from one statement. Product rules are unchanged.
- **6c, `oral-study`:** rewritten and off `legacyModules`, with tests written from scratch for every layer in the place of the old HTTP tests. A review state is replayed from the learning events and the quiz answers of the question's current substantive content, so it names no event, quiz or check, and both study modes store `rules_version` on their learning events. The `earned_xp` columns of self-assessments and quiz answers are gone: the activity is reported to `LearningRewards` before the answer is stored, and nothing is updated afterwards. The unused `earnedXp` of the oral session quiz is out of the API. A round completed by a withdrawal is rewarded with the next regular self-assessment.

## Steps

| Step                                                                                    | Status  |
| --------------------------------------------------------------------------------------- | ------- |
| 1. Audit, isolated test services, E2E baseline                                          | Done    |
| 2. Standards, ADRs, lint rules, `@effect/vitest`                                        | Done    |
| 3. Move to `packages/backend` and `apps/worker`, PascalCase                             | Done    |
| 4. Shared mechanisms: errors, transactions, storage, jobs, clean migrations             | Done    |
| 5. Pilots: `notifications`, `mock-exams`. **Owner review**                              | Done    |
| 5.5. Finish the skeleton                                                                | Done    |
| 5.6. Harden the skeleton after the full review                                          | Done    |
| 6a. `identity`, `staff`, `qualifications`, `learning`                                   | Done    |
| 6b. `preparation`, `gamification`, `sources`, `learning-content`                        | Done    |
| 6c. `written-study`, `oral-study`                                                       | Done    |
| 6d. `submissions`, `editorial-work`                                                     | Done    |
| 6e. `public-profile`, `content-catalogue`                                               | Done    |
| 6f. Workflows: publishing, source editorial, submissions, updates, reset, deletion      | Done    |
| 6f+. Personal data follow-up, agreed by the owner on 2026-12-25                         | Done    |
| 6g. Frontend review against the new backend                                             | Pending |
| 7. Docker images, CI, documentation, removal of old tests and workarounds, final review | Pending |
