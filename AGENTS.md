## Agent skills

### Code conventions

Write self-describing code without narrative comments. Before changing code or delegating implementation, read [CODING_STANDARDS.md](CODING_STANDARDS.md), including its Comments policy, backend responsibilities, collection contracts, dates and public onboarding; pass those standards to implementers.

Before changing backend code (`apps/api`, `apps/worker`, `packages/backend`), read [docs/backend.md](docs/backend.md). It applies to rewritten code, and new code copies its [reference implementations](docs/backend.md#reference-implementations). For a module listed in `legacyModules` in the [architecture policy](packages/tools/src/oxlint/architecture-policy.ts), also read [ADR-0036](docs/adr/0036-effect-service-composition.md) for Effect services, transaction boundaries and layer registration, and follow [Adding a queue](docs/background-jobs.md#adding-a-queue) when adding one.

### Frontend applications

Before changing any application under `apps/` that renders UI (`platform`, `admin` and later ones), read [docs/frontend.md](docs/frontend.md). Its rules and the frontend sections of [CODING_STANDARDS.md](CODING_STANDARDS.md) apply to all of them.

### UI components

Before adding or reshaping a reusable React component, follow [vercel-composition-patterns](.agents/skills/vercel-composition-patterns/SKILL.md): compound parts sharing context, with variants expressed as composition.

### Review workflow

Before handing back any implementation, the agent responsible for delivery must run [code-review](.agents/skills/code-review/SKILL.md) on the full task change against the original request or issue, even when working without `implement`. Verify findings, fix confirmed issues and rerun affected checks. After any further edits, repeat the affected reviews on the updated change. Completion requires all applicable review reports, no unresolved confirmed findings and a passing final `pnpm check`. Summarize each review, fixes and any fallback used.

Commit finished work locally in logical steps, on a branch other than `dev` or `main`; create the branch first when needed. Push or open a PR only when explicitly requested. While iterating, check only the touched workspace (`pnpm exec turbo type-check --filter=<package>`, `pnpm exec turbo test --filter=<package> -- <path>`; turbo rebuilds the packages it depends on first); `pnpm check` is the final gate before handing back completed code changes. API and E2E tests need the test services, so prefix their focused command with `scripts/with-test-services.sh`. After adding or moving files between features or packages, also run the `@inzpro/tools` tests, which check file layout.

After changing how a page looks, open it in the browser preview on that application's running dev server (platform `http://localhost:8001`, admin `http://localhost:8002`), check it at 375 px and at desktop width, and close the tab before handing back. A full page snapshot is costly: check facts (an element is there, nothing overflows) with a small `preview_evaluate` expression and take one screenshot per width.

For a protected page, reuse the signed-in preview session. If signed out, start e-mail code sign-in for the intended account, asking for the address if unknown. On a local dev server the code is in the local outbox: run `pnpm otp`, check that the printed address is the intended one and enter the code yourself. On any other environment request the code through the private `request_secret` input, or let the user enter it on the sign-in page if the preview cannot accept a secret. Keep codes out of chat. Resume verification on the requested page after sign-in.

### Search

Search the code with `git grep` or `rg`; both skip ignored build output such as `dist/`.

### Product context

Before product planning or implementation, read `docs/specifications.md` for the system spec, feature specs, and the decision map.

### Issue tracker

Track issues and specs in GitHub Issues for InzynierPROTeam/inzynierpro.
Read `docs/agents/issue-tracker.md` before tracker operations.

### Triage labels

Use the five default triage labels.
Read `docs/agents/triage-labels.md` before triaging or applying labels.

### Domain docs

Use a single-context layout.
Read `docs/agents/domain.md` before exploring the codebase.

### Client queries

Before adding or changing client actions, queries or query keys, read [packages/queries/README.md](packages/queries/README.md) and [packages/api-client/README.md](packages/api-client/README.md) for module layout, Effect execution, and hierarchical cache invalidation.

### Package architecture

Before changing module boundaries or file layout, adding a package, moving shared code, or changing dependencies, read [docs/architecture.md](docs/architecture.md) and the affected package README.
