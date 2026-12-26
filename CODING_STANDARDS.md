# Coding standards

Judgement calls for review. Mechanical rules live in Oxlint (`.oxlintrc.json`); this file covers what a linter cannot decide.

## Follow V1

For the backend, V1 is a product reference only; backend code takes its shape and names from [docs/backend.md](docs/backend.md). Elsewhere, when V1 (`~/Developer/inzynier-pro`) already solves the same problem (a form, an auth flow, a feature folder, a package), the V2 code mirrors its shape and naming. A deviation earns a one-line reason in the change: a V1 bug, a missing V2 dependency, or an Effect v4 API difference.

## Simplicity

Write the simplest code that does the job: straightforward, readable top to bottom, with no abstraction that nothing needs yet. When code turns complicated (a hack, a workaround around a library, an unusual mechanism, several parts kept in step by hand), the design is wrong: change the data shape, the contract or the component tree until the code is plain. A form that needs `setFieldValue`, listeners or refs to keep its fields consistent has the wrong shape.

## Named values

`conventions/no-magic-numbers` and `conventions/no-magic-strings` require names; review decides where each name lives. A limit, status or kind that several places depend on is one constant owned by its module, in `packages/domain` when the API, validation and UI share it. A value with one consumer is a module constant in that file.

## Frontend features

The frontend sections apply to every web application under `apps/`: `platform`, `admin` and any added later. Routes, page layout and data loading are in [docs/frontend.md](docs/frontend.md).

Place code with its business owner. Feature-owned helpers and controls may be imported by other features without becoming global. A helper with nothing feature-specific belongs in app-level utilities; an adapter to an external library or system belongs in `lib`. Types stay with their consumer unless sharing justifies extracting them.

A sub-domain with its own pages and hooks (`oralKnowledgeCheck` next to `oralContent`) is its own feature.

Components read route state (search params, route context) through the feature's route API constant at the place that uses it. Props carry component inputs, not route state passed down the tree.

## Frontend UI

Build new UI from what already exists. Look at how other pages solve the same shape (the written counterpart of an oral page, another list, another tile), reuse the application's global components in `src/components` and `@inzpro/ui`, mirror what another application already does (`apps/platform` first), and when none fits, check whether a shadcn/ui component does before writing one by hand.

A file holds one component and the pieces that make no sense without it: its skeleton, empty and error states, and small presentational parts (a row, a label) that take props and that only it renders. The parts of one compound component, sharing its context, count as one component. A piece moves to its own file once it has its own query, mutation, form or state, gains a second user, or is a part of the page a reader looks up by name (a section, a form, a dialog, a field). Apply this to the components a change adds or reshapes.

Compose components from pieces, the shadcn/ui way: a component takes children or element slots (`trigger?: React.ReactElement`) and the caller assembles the whole, rather than mode props that switch between variants inside it.

Creating a record is its own page with its own route. Dialogs hold confirmations and short edits of an existing record.

Label a checkbox or radio by wrapping it in a `Label`; an `id` with `htmlFor` is for a control that cannot be wrapped. `FieldLabel` marks a checked control with a background, so it wraps only choice cards.

Use grid only where the layout is genuinely two-dimensional or a fixed column split; otherwise flex.

Each view has one primary action, the one the view exists for. Other actions use quieter variants so they keep the hierarchy instead of competing with it.

Every state of the data (loading, loaded, empty, error, and each status of a loaded entity) is its own component, and a status switch is an exhaustive `Match`. A component's skeleton and error live in its file. The skeleton reproduces the loaded layout's elements and classes, so nothing shifts when the data arrives. Empty and error states use `Empty`.

Boundaries go as low as they can. A query or mutation hook runs in the lowest component that renders its data or triggers it, and that component owns the branches the data decides (an ended session's menu item, a footer action). `SuspenseQuery`, from the application's `components/SuspenseQueryBoundary.tsx`, and state hooks wrap only the elements that depend on them; static labels and headings stay outside, so a load or state change re-renders the least. A parent renders such a child without props when the child can read its inputs from the route itself.

Derive values from query data in the query's `select`, so the render and `isDataEmpty` read the same result instead of checking the data twice.

A route loader prefetches every query its page renders on entry, with the exact request the component uses, following [Loading data](docs/frontend.md#loading-data). Adding a query component to a page, including a shared tile, adds its options to that page's loader; a query whose request depends on another result is chained after it. Queries rendered only after interaction, such as in a dialog, popover or sheet, stay out of the loader.

## Forms

Forms use TanStack `useForm` with an Effect schema through `Schema.toStandardSchemaV1`, as in `features/auth/components/SignInForm.tsx`. Field state lives in the form, not in `useState`. Failed submissions surface through `toast.promise`; auth failures use `getAuthErrorMessage` from `@inzpro/auth-client/error`.

A form's schema lives in the file that calls `useForm`, unexported: inline in `validators`, or as a constant above the component (a function when it reads Paraglide messages, so they follow the current locale). A feature's `validation.ts` holds URL search and route parameter schemas, plus a field schema several forms share, such as `draftReferences`, which each form composes into its own struct.

Write each form out in its component: the `useForm` call, default values, submit and fields. Similar forms repeat these, because a shared form factory or config helper costs more to read than the repetition saves. `useForm` takes `defaultValues` straight from the query data, and a value the submit needs, such as the version being edited, is one of the form values.

## Effect

- Internal absence is an `Option`; public HTTP DTOs and client query caches use JSON-compatible values, including `null`.
- Apart from [named values](#named-values), a value used once stays inline at its call site. A module constant such as `const isEmail = Schema.is(Email)` earns its place only through reuse or a name that explains something the expression does not.

## Thin wrappers

Shared packages that adapt one layer to another stay thin: `@inzpro/queries` passes an api-client action to `effectQueryOptions`, nothing more. A function that only renames another call (`const currentSessionOptions = () => currentSessionQueryOptions(apiHttpClient)`) is inlined at its call sites.

## Language

Polish is for UI text, validation feedback shown by applications, e-mails, SEO, public route paths, educational content and development catalogue data displayed as product content. HTTP API error codes and technical message fields are English; clients map typed errors to Polish presentation instead of displaying raw API messages. Identifiers, comments, test descriptions, purely technical fixtures, documentation, ADRs, the glossary and issues are English. User-visible seed labels use realistic names. Route-group identifiers and HTTP contract field names are technical identifiers. An application with message files (`apps/<app>/messages`) keeps all its UI text there, in every language it offers. Keep proper names (PIIB, IARP, InżynierPRO) and existing public identifiers intact. Glossary entries carry the Polish UI term beside the English one.

## Comments

Default to comment-free code. Names, types, structure and tests express our own behaviour, including business rules, transactions, cache invalidation and navigation choices. Internal models, reader/repository ports and exported functions earn no automatic documentation. Put lasting design decisions in their owning ADR. Remove narration, paraphrases, section banners and commented-out code; a small rename is preferable to an explanation.

`conventions/comment-policy` lists the allowed exception prefixes. Code review checks only the exception comments a change adds or edits, as part of its standards pass: a prefix does not make narration acceptable, and `EXTERNAL:` is not a label for our own decisions.

## Semantic primitives

Use concrete branded schemas for concurrency versions and meaningful quantities. Keep semantic types in catalogue options, request/response fields, service interfaces and query keys. Presentation drafts, arithmetic intermediates and loop indices may remain primitive; decode them at the domain boundary.

## Backend

Backend code follows [docs/backend.md](docs/backend.md): its layers, names, errors, persistence, jobs, logs and tests. The [SQL](#sql) rules below are part of it.

## SQL

[docs/backend.md](docs/backend.md#persistence) places the files.

`packages/backend/src/database/tables` describes every application table. `testing/TableDefinitions.integration.test.ts` compares those definitions with the migrated database, so a schema change edits the migration and the definition together.

### Files

- `<Topic>Statements.ts` holds every query and exports `make<Topic>Statements(sql)`, plus `make<Topic>Lookups(sql)` for resolvers.
- Readers and repositories call those statements and assemble domain values. They only pass the `SqlClient` on; building a query or fragment with it belongs in a statements file (`conventions/typed-sql`).
- Adapters turn storage failures into `InfrastructureError` with `InfrastructureError.wrap('Name')`, which lets business failures through. A new kind of storage failure joins `StorageFailure` in `runtime/InfrastructureError.ts`.
- A port implemented across several files closes each part with `satisfies` against a `Pick` of the service, which types the method parameters. `conventions/typed-effect-fn-parameters` rejects parameters that would silently be `any`.

### Queries

Every query is a named declaration with checked input and output:

```ts
const answerCount = Table.select(dailyLearningActivity.pick('answerCount'))

findAnswerCount: SqlSchema.findOneOption({
  Request: Schema.Struct({ userId: UserId, studyDay: DateTimeUtc }),
  Result: answerCount.Result,
  execute: ({ userId, studyDay }) => sql`
    SELECT ${answerCount.columns}
    FROM ${dailyLearningActivity}
    WHERE ${dailyLearningActivity.userId} = ${userId}
      AND ${dailyLearningActivity.studyDay} = ${studyDay}
    LIMIT 1
  `,
}),
```

- `findAll` returns a list, `findOneOption` a row that may be absent, `findOne` a row that must exist, `void` nothing. Writes are declared the same way as reads.
- An existence check is `SELECT 1` with `Result: Schema.Struct({})`, and a query without input has `Request: Schema.Void`. A reader that needs a row's type takes it from the selection (`typeof answerCount.Result.Type`).
- `SqlResolver.findById` serves shared reference data by id, so concurrent lookups become one query. A read that filters by owner or access stays an `SqlSchema` query with those predicates.
- Outside a transaction, run independent reads concurrently. Inside one, run statements in order.
- A paginated query is one `paginate<Subject>` declaration in the statements file, built with `cursorQuery` (`~backend/runtime/database/CursorPagination.js`) or `offsetQuery` (`~backend/runtime/database/OffsetPagination.js`). Its `rows` statement selects the matching rows; the helper owns ordering, the window, the cursor and the total. A reader maps the page with `mapCursorPage` or `mapOffsetPage`. `conventions/paginated-queries` checks this.

### Tables and columns

| Need                                 | Write                                                               |
| ------------------------------------ | ------------------------------------------------------------------- |
| A table, or a second reference to it | `users`, `users.as('u')`                                            |
| Selected columns and their `Result`  | `Table.select({ position, ...owners.pick('name'), xp: total })`     |
| A computed column                    | ``Table.expression(Schema.Boolean)`${x.qualifiedAt} IS NOT NULL` `` |
| A column from the `LEFT JOIN` side   | `Table.nullable(owners.name)`                                       |
| Inserted or updated values           | `users.insertSchema(...)`, `updateSchema(...)` with `sql.insert`    |
| A bare column list                   | `Table.names(x.userId, x.studyDay)`                                 |
| `ON CONFLICT ... DO UPDATE SET`      | `Table.assignExcluded(x.currentStreak)`                             |

- Real tables, views and their columns come from definitions. The names a CTE or subquery derives are plain text.
- A `Result` or `Request` narrower than its column (a brand, a literal set) belongs in the table definition.
- `pick` keeps the order of its arguments; `insertSchema` and `updateSchema` keep the definition's order. An `INSERT ... SELECT` lists both sides explicitly.

### Values the database assigns

Migrations give `id` columns `DEFAULT uuidv7()` and timestamps their defaults. Such columns are `Model.GeneratedByDb`: an insert omits them and reads them back with `RETURNING`. When the application needs an id before the insert, it uses `SecureRandom.uuidV7()`.

### Layout

Keywords are uppercase. Each clause and each `AND` or `OR` starts a line. Aliases are short and mean the same thing throughout a file.

## Testing

ADR-0015 sets the strategy; this section is how to apply it. Name tests after behaviour in English and use glossary terms. Backend tests follow [docs/backend.md](docs/backend.md#tests); the rows below are for the other workspaces.

| What changes                                                                                           | Test it with                                                                              |
| ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| A pure rule or policy (`*Rules.ts`, `*Policy.ts`, schema messages; a form's messages through the form) | A unit test beside it. Supply services through layers with in-memory values, never mocks. |
| A client action, query or React hook in a package                                                      | A test beside it with the scoped HTTP test server from `@inzpro/testing`.                 |
| A UI component with its own logic (state, branching, side effects)                                     | A behaviour test beside it. A pure styling wrapper over shadcn or ui-sdk gets no test.    |
| A user flow across pages: sign-in, onboarding, guards, study                                           | An E2E test in `apps/e2e`.                                                                |

Data and isolation:

- Every test creates its own account with a unique e-mail. Tests never truncate tables or depend on order, so files and workers run in parallel against one database.
- The catalogue comes from the idempotent technical seed.
- Business time is fixed (`catalogueTestTime`), so exam sessions do not expire under the suite.

E2E:

- Select by role and Polish accessible name, as a user reads the page (`getByRole('button', { name: 'Zaloguj się' })`).
- Sign in through the UI only when signing in is part of the behaviour under test, as in sign-in or guest onboarding. Other tests start from the `signedIn` or `onboarded` fixtures, which sign in through the API and share the session cookie.
- Read sign-in codes from the outbox file; never add test-only endpoints to the API.
- Assert what the user sees and where they land, not request payloads or internal state.
- A flaky test fails CI: CI retries a failed test once only to record its trace, and a test that passes on retry still fails the run. Fix the cause (usually a missing web-first assertion) rather than raising retries or timeouts.

Coverage is reported per workspace in the CI job summary. It informs review; no threshold blocks a change.

## Contract and persistence review

A request carries only what the caller chooses. The server builds what it can derive or already knows, such as the fixed options of a true/false question, so the contract offers no way to send them wrong.

Check that a resource collection follows the pagination decision in ADR-0014, rather than mistaking bounded configuration values for a collection. Verify that clients can fetch subsequent pages and that filters and account identity participate in the appropriate cache keys.

Use the existing schema directly when it already expresses the complete request; extend its fields only when adding or changing fields. Preserve endpoint-derived request types instead of hiding a newly required field with assertions, Partial or optional fields.

Keep finite literal choices reusable: export named literals, then a readonly values tuple, then the schema consuming that tuple.
