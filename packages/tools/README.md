# @inzpro/tools

Repository development checks and their regression tests: repository-wide checks in `src/repository` (acyclic features, backend layout, dead exports, documentation links, decision records and the [backend check table](../../docs/backend-checks.md)), the Oxlint `architecture`, `conventions` and `anti-slop` plugins, the workspace dependency policy and the shared TypeScript configs.

**Runtime:** Node.js development tooling and CI. Not application runtime code.

## Usage

```sh
pnpm lint
pnpm exec turbo test --filter=@inzpro/tools
```

Each rule's diagnostic states the convention, and its adjacent `*.test.ts` regression cases define the exact accepted syntax. [architecture-policy.ts](src/oxlint/architecture-policy.ts) and [source-role-policy.ts](src/oxlint/source-role-policy.ts) are the executable dependency and file-role catalogues.

## Backend layout rules

The rules for `packages/backend` and `apps/worker` (file roles, imports, public exports, table ownership, names and test conventions) apply to the roots in `backendRoots`. A module listed in `legacyModules` is skipped by them and only its boundary with rewritten code is checked. Remove a module from the list when it is rewritten; a repository test fails on a listed module that no longer exists. A model that reads another owner's tables is listed in `crossOwnerReads` with its reason.

## TypeScript configs

Workspaces extend `@inzpro/tools/tsconfig/<name>.json`: `library.json` (Node packages and the API), `library-dom.json` (React and browser packages) or `effect.json` (Effect language service, also used by the Vite and Playwright apps). A workspace's own `tsconfig.json` adds only its `paths`, `types` and app-specific options.

## Extending a check

Add a custom rule only for a concrete gap that existing Oxlint rules do not cover. A new responsibility extends the role policy, its semantic checks and positive and negative regression cases in the same change; do not disguise a new responsibility as a helper to satisfy lint, and do not create placeholder folders.
