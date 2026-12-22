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
7. **One public entry per module**, `public.ts`. A module's `http/` is private without exception:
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

## Way of working

- Each step has its own branch and pull request into `refactor/architecture-vnext`. Dependent steps are stacked, independent modules are not.
- An agent other than the author reviews each step. It is merged when the review has no open findings and the tests pass.
- At most three agents write code at once, each in its own worktree with its own test services.
- Agents working in parallel run focused tests with `VITEST_MAX_WORKERS=4`. The E2E suite runs alone: next to another full suite its slowest tests exceed their time limits.
- Pull requests into the refactor branches do not measure coverage: it slowed the old API tests past their time limits. Step 7 brings it back for the new tests.
- A module is audited before it is rewritten.
- The owner reviews twice: after the pilots, and before the final pull request to `dev`, which the owner merges.

## Baseline

Commit `6c520b06`: `pnpm test` passes, with 1099 API tests in 146 files. 110 of 111 E2E tests pass; the knowledge check test at 1280 px was flaky, because it looked for one dialog while a second was closing.

## Open items

- No test starts the complete worker, because it would process the jobs of every other test. `apps/worker` gets a start-up test on its own database in step 3.
- **Step 3:** add `apps/api` to `backendRoots` once it is thin; add the `~backend/*` alias; register `backend` and `worker` in the package policy and teach `workspace-imports` about `testing/`, the alias and package exports; point the rules that match `apps/api/src` at the legacy modules in `packages/backend`; exempt legacy modules from the `database/` import rule or move the schemas their tables import; change the `no-service-constructor-imports` exemption to `*Statements`; give `lib/`, `middleware/`, `worker/` and `test/` files a role; narrow what `application/` may import from `database/` and `runtime/` to what `docs/backend.md` lists.
- **Step 3:** the test harness moves from `apps/api/src/test/harness` to `testing/` with PascalCase names, `*.unit.test.ts` becomes `*.test.ts`, and the old tests keep their own Vitest project.
- **Step 4:** only PostgreSQL is separate per test worker; Redis and object storage are shared. The harness needs a settable business clock before the first time-dependent test.
- **Step 5:** a rewritten module that uses a module not yet rewritten declares that dependency in the policy.
- **Step 6:** name the write access of `staff` to `users.role` as an explicit exception; give user locks, Better Auth adapters and the ELI integration a file role.

## Steps

| Step                                                                                    | Status  |
| --------------------------------------------------------------------------------------- | ------- |
| 1. Audit, isolated test services, E2E baseline                                          | Done    |
| 2. Standards, ADRs, lint rules, `@effect/vitest`                                        | Done    |
| 3. Move to `packages/backend` and `apps/worker`, PascalCase                             | Pending |
| 4. Shared mechanisms: errors, transactions, storage, jobs, clean migrations             | Pending |
| 5. Pilots: `notifications`, `mock-exams`. **Owner review**                              | Pending |
| 6a. `identity`, `staff`, `qualifications`, `learning`                                   | Pending |
| 6b. `preparation`, `gamification`, `sources`, `learning-content`                        | Pending |
| 6c. `written-study`, `oral-study`                                                       | Pending |
| 6d. `submissions`, `editorial-work`                                                     | Pending |
| 6e. `public-profile`, `content-catalogue`                                               | Pending |
| 6f. Workflows: publishing, source editorial, submissions, updates, reset, deletion      | Pending |
| 7. Docker images, CI, documentation, removal of old tests and workarounds, final review | Pending |
