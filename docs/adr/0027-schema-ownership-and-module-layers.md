# Schema ownership and module layers

Every data schema has exactly one home, decided by what it describes. A single value or rule that clients and the backend both need is **vocabulary** and lives in `@inzpro/domain`: branded identifiers, literal codes, value primitives such as `UtcIsoDateTime`, `QuestionCount` and `PageLimit`, limits and pure helpers like `nextUserExamGoalVersion`. Any object that crosses HTTP is a **DTO** and lives in `@inzpro/api-contracts`: resources, requests, responses, pagination parameters and envelopes, and transport errors. Everything else is private to the owning API module: **models** with `DateTimeUtc` and `Option`, business errors, service, reader and repository contracts, and **rows** that stay inside their PostgreSQL adapter. `@inzpro/domain` therefore contains no object schemas, and the backend's cursor mechanics live in `packages/backend/src/database`.

A module model is declared independently of its DTO and of its rows, even when they share most fields. A model built by spreading DTO fields made the backend domain depend on the public HTTP shape, and rows derived from models chained a single API change through three layers. The duplicated fields are the price of letting the API, the domain and the database change separately. Rows decode straight into the model only when the columns match it one to one; otherwise the adapter declares a private row schema and maps it explicitly.

The layer folders inside a module that this decision first set were replaced by the layout of [ADR-0037](0037-target-backend-architecture.md), described in [docs/backend.md](../backend.md#inside-a-module). The `conventions/domain-vocabulary` lint rule keeps object schemas out of `@inzpro/domain`.

## Considered options

- **Shared object schemas in `@inzpro/domain`**: this was the earlier layout. In practice the package collected DTOs with ISO strings, and backend models then extended them.
- **Effect `Model.Class` with select, insert and JSON variants from one definition**: rejected because it couples the contract package to persistence variants and hides the DTO/model/row split we want reviewers to see.
- **Flat module folders with role suffixes only**: rejected because the direction of dependencies cannot be checked by path, and ten roles in one folder stopped being readable.

## Learning module ownership

Personal written and oral learning are separate `written-study` and `oral-study` modules across the backend, contracts, client and queries. Their common `learning` module owns reusable session vocabulary, lifecycle/round rules and review scheduling, with neither mode importing the other. The oral mini-quiz stays with oral learning because answering it updates oral review evidence in the same transaction. Commands of every module open transactions through the `Transaction` service in `packages/backend/src/runtime/database/Transaction.ts`, whose single adapter preserves rollback and the original operation failure; no mode obtains transactions through another mode's repository, and repositories expose persistence operations only.

Transport modules have fixed role files. Clients default to `modules/<module>.ts` and may group topic files under a module directory. Queries separate `keys.ts` from `queries.ts`, with topic directories available for larger roles. A role uses a file or a directory, never both. Layer and role rules apply recursively; grouping does not change ownership or dependencies. A path or assignment change invalidates both learning modes' path groups. Account-scoped notes and favourites remain shared across paths within their mode. Executable placement rules live in the conventions plugin, and the package READMEs own the usage examples.
