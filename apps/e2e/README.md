# @inzpro/e2e

Browser tests of critical user flows across the platform, the admin panel and the API.

**Runtime:** Playwright (Chromium) on Node.js. Not a dependency of any application.

## Running

```sh
pnpm test:e2e
```

The command starts throwaway PostgreSQL and Redis, migrates them, then Playwright starts:

- the API from `packages/backend/src/testing/e2e/server.ts`: production HTTP composition, the technical catalogue, the catalogue test date, and sent e-mails appended to `.outbox/emails.jsonl`;
- a production build of the platform served by `vite preview` in the Cloudflare runtime;
- a production build of the admin panel served by `vite preview`.

CI runs two workers per runner; unique accounts and client addresses isolate the tests. A retry records diagnostics but a flaky pass still fails CI.

`scripts/with-test-services.sh` picks free ports, so the suite runs beside the development servers and beside the suites of other worktrees. After a failure, open the trace with `pnpm --filter @inzpro/e2e exec playwright show-trace <trace.zip>`.

## Writing tests

- Add platform specs under `src/platform/<area>/`. The current areas are `account`, `written`, `oral`, `mock-exams`, `sources`, `chamber`, `submissions`, `motivation`, and `path`. Playwright runs them in the `platform` project.
- Add admin specs under `src/admin/<area>/`; they run in the `admin` project. The current areas are `access`, `content`, `team` and `work`.
- Add application fixtures under `src/fixtures/platform/` or `src/fixtures/admin/`, and application-independent fixture code under `src/fixtures/shared/`.
- In admin specs, `createStaffAccount(role, ...permissions)` signs an account in and gives it that role and those permissions, and `shareSession(page, jar, adminUrl)` opens the panel with that session.
- Place reusable helpers (for example, outbox reads, live-region locators and poster downloads) in `src/support/`. Specs import fixtures and helpers without importing other specs.
- Start from the `visitor`, `signedIn` or `onboarded` fixtures. `test.use({ accessScope: 'written' })` changes the exam parts of the `onboarded` path, and `test.use({ pathConfiguration: smallPathConfiguration })` onboards to the small second path, whose learning round takes three answers and which has no mock exam blueprint. The default path has eight written questions per category and the seeded mock exam.
- Each test is its own client address and its own account, so tests run in parallel.
- `test.use({ emailDomain: materialUpdateEmailDomain })` gives the `onboarded` account an address on that domain. The E2E API server polls for such learners on the default path and gives each one seeded material update notice, so other tests' notification counts stay unaffected. The domain mirrors `packages/backend/src/testing/e2e/server.ts`; update both together.
- Path fixture IDs mirror `packages/backend/src/testing/legacy/Preparation.ts`; update both when the technical seed changes. The visitor fixture injects the client address through Playwright routing to avoid adding a browser CORS preflight. It freezes only the browser's `Date` to match the API's catalogue clock, so timers, animation frames and `performance.now` stay real: Playwright's `page.clock` replaces them and left closing dialogs stuck. Cloudflare SSR retains its real clock, so every test also proves that a page hydrates when the two clocks differ: an uncaught page error fails the test. After `goto` and `reload` the fixture waits until React handles the buttons and fields of the page, because earlier clicks are lost.
- Every page asks for reduced motion, which the shared stylesheet honours for entering and leaving, so no spec clicks into a moving dialog or expanding group.
- Follow the E2E rules in [CODING_STANDARDS.md](../../CODING_STANDARDS.md#testing).

## Dependencies

Follow the workspace dependency directions in [architecture-policy.ts](../../packages/tools/src/oxlint/architecture-policy.ts). Specs exercise the applications over HTTP and can run API fixture scripts to prepare test data.
