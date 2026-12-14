# SQL through typed table definitions

SQL stays hand written and runs on Effect SQL. What made it hard to read and unsafe was not SQL: table and column names were typed as text, rows were often trusted instead of checked, and queries sat in the middle of the code that composes their results. Query types could not tell a renamed column from a correct one.

`apps/api/src/database/tables` describes every table and view once, as an Effect `Model.Class`. That is the shape of the database and nothing else: PostgreSQL adapters use it, and it is never a domain model or a DTO, so ADR-0027's split between model, DTO and row stands. Queries stay in their module, as ADR-0013 requires; only these definitions are shared. A test compares the definitions with the migrated database. Queries interpolate those definitions and are declared with `SqlSchema` or `SqlResolver` in `*.statements.postgres.ts`, so input is encoded and rows are decoded through schemas; readers and repositories compose them and map their failures. The `conventions/typed-sql` lint rule enforces the placement. CODING_STANDARDS.md shows how to write a query.

The database assigns identifiers (`uuidv7()`) and timestamps, so an insert omits them and returns what it needs.

A column name is now checked by the compiler. The meaning of a predicate is not: a lost condition, order or lock still needs a test that would notice it. Writes are validated against column schemas, which is stricter than passing values straight to the driver.

## Considered options

- **Drizzle or Kysely**: rejected because a second runtime and type system would sit beside Effect, and the team wants queries, errors and transactions in one model.
- **Definitions generated from the database**: rejected because column types cannot express branded identifiers or literal domain values.
- **Own schema variants instead of `Model`**: rejected because its select, insert, update and database-generated variants already cover the need.
- **`SqlModel` repositories**: they cover operations by identifier only, while most queries join, filter and lock.
