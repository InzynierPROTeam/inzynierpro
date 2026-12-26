# Backend checks

Which check enforces each rule category of the backend architecture. The conventions themselves are in [backend.md](backend.md); each rule's diagnostic states what to do instead, and the `*.test.ts` file beside a rule defines the accepted syntax.

- `conventions/*`, `anti-slop/*`, `anti-slop-effect/*` and `architecture/*` are our own rules in [packages/tools](../packages/tools/README.md). The other identifiers are Oxlint rules and Effect diagnostics (`effecttsgo/*`).
- `pnpm lint` fails on warnings as well as errors.
- `test/…` names a repository check in `packages/tools/src`, run by `pnpm exec turbo test --filter=@inzpro/tools`.

A repository check fails when a rule named here is switched off or a test file named here is gone.

## Architecture boundaries

| Category                                 | Enforced by                                                                                                                                 |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Allowed dependencies between workspaces  | `architecture/workspace-imports`                                                                                                            |
| Allowed dependencies between modules     | `conventions/backend-imports`, `test/oxlint/architecture-policy.test.ts`                                                                    |
| Allowed dependencies between layers      | `conventions/backend-imports`                                                                                                               |
| Imports through public interfaces only   | `conventions/backend-imports`, `conventions/public-exports`, `architecture/workspace-imports`                                               |
| No deep imports into another module      | `conventions/backend-imports`                                                                                                               |
| No cycles                                | `import/no-cycle`, `test/oxlint/architecture-policy.test.ts`, `test/repository/feature-dependencies.test.ts`                                |
| Packages do not import applications      | `architecture/workspace-imports`                                                                                                            |
| Frontends do not import the backend      | `architecture/workspace-imports`                                                                                                            |
| Production does not import test code     | `conventions/backend-imports`, `architecture/workspace-imports`                                                                             |
| Ports stay behind the application layer  | `conventions/port-access`                                                                                                                   |
| Domain does not depend on infrastructure | `conventions/backend-imports`, `conventions/pure-domain`                                                                                    |
| Modules do not depend on workflows       | `conventions/backend-imports`                                                                                                               |
| Inbound and outbound adapters            | `conventions/backend-imports`, `conventions/effect-layers`, `conventions/context-keys`, `conventions/layer-registration`                    |
| Ownership of infrastructure              | `conventions/table-ownership`, `conventions/backend-imports`, `conventions/backend-boundaries`, `conventions/no-runtime-outside-boundaries` |

## File naming

| Category                          | Enforced by                                                                |
| --------------------------------- | -------------------------------------------------------------------------- |
| PascalCase files                  | `unicorn/filename-case`, `conventions/backend-file-roles`                  |
| kebab-case folders                | `conventions/directory-names`                                              |
| Suffixes and location             | `conventions/backend-file-roles`, `test/repository/backend-layout.test.ts` |
| Area folders of a layer           | `test/repository/backend-layout.test.ts`                                   |
| Test names and location           | `conventions/test-placement`                                               |
| A test matches the file it tests  | `conventions/test-placement`, `test-files`                                 |
| Names of technical files          | `conventions/backend-file-roles`                                           |
| Namespace import matches the file | `conventions/namespace-imports`                                            |

A file that has no role in the table fails, so a new kind of file cannot escape the other rules.

## Imports and exports

| Category                                  | Enforced by                                                          |
| ----------------------------------------- | -------------------------------------------------------------------- |
| Namespace imports for operations          | `conventions/namespace-imports`                                      |
| Named imports for services and schemas    | `conventions/namespace-imports`                                      |
| Workspace aliases and relative imports    | `conventions/backend-import-paths`, `architecture/workspace-imports` |
| No uncontrolled re-exports and `export *` | `architecture/no-reexports`, `conventions/public-exports`            |
| Exceptions for `public.ts`                | `conventions/public-exports`                                         |
| No accidental barrel files                | `architecture/no-reexports`, `conventions/backend-file-roles`        |
| Dynamic imports name their target         | `conventions/backend-imports`                                        |
| No private type-only imports              | `conventions/backend-imports`                                        |
| Public entry points                       | `architecture/workspace-imports`, `conventions/backend-imports`      |

## Effect

| Category                            | Enforced by                                                                                                                                                |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Use of `Effect.fn`                  | `conventions/traced-backend-operations`, `conventions/typed-effect-fn-parameters`, `effecttsgo/effect-fn-opportunity`, `effecttsgo/effect-fn-implicit-any` |
| Operation names                     | `conventions/operation-names`                                                                                                                              |
| Span names                          | `conventions/span-names`, `conventions/traced-backend-operations`                                                                                          |
| Full names of service variables     | `conventions/service-variable-names`                                                                                                                       |
| Running Effects only at boundaries  | `conventions/no-runtime-outside-boundaries`, `effecttsgo/run-effect-inside-effect`                                                                         |
| No `async` or `await`, no `Promise` | `conventions/no-promises-in-core`                                                                                                                          |
| No `throw`, `die` or `orDie`        | `conventions/no-defects-in-core`                                                                                                                           |
| Catching every error                | `conventions/no-swallowed-errors`, `effecttsgo/catch-to-ignore`                                                                                            |
| Ignoring errors                     | `conventions/no-swallowed-errors`                                                                                                                          |
| Unsafe `Option` and `Result` reads  | `conventions/no-unchecked-values`                                                                                                                          |
| Manual fibers and resources         | `conventions/no-forks-outside-boundaries`, `conventions/no-manual-scopes`                                                                                  |
| Location of Layers                  | `conventions/effect-layers`, `conventions/layer-registration`, `effecttsgo/scope-in-layer-effect`                                                          |
| Running an operation more than once | `conventions/no-retries-outside-boundaries`                                                                                                                |
| Needless Effect wrappers            | `effecttsgo/unnecessary-effect-gen`, `effecttsgo/unnecessary-pipe`, `effecttsgo/unnecessary-pipe-chain`                                                    |
| Leaking private dependencies        | `effecttsgo/leaking-requirements`, `effecttsgo/missing-effect-context`, `conventions/layer-registration`                                                   |

`Effect.repeat` with an `until` or `while` condition is allowed: it is a loop over successful results, such as reading again after another request won a race. Repeating after a failure is not.

## Domain modelling

| Category                             | Enforced by                                                                                          |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| Branded identifiers                  | `conventions/domain-identifiers`                                                                     |
| No transport or persistence models   | `conventions/backend-imports`                                                                        |
| A Decider has no infrastructure      | `conventions/backend-imports`, `conventions/pure-domain`, `conventions/backend-file-roles`           |
| A Policy does not write              | `conventions/queries-read-only`, `conventions/pure-domain`                                           |
| No global I/O in application code    | `conventions/pure-domain`                                                                            |
| A Decider is deterministic           | `conventions/pure-domain`                                                                            |
| Reading the clock in the wrong layer | `conventions/pure-domain`, `conventions/clock-boundaries`, `anti-slop-effect/prefer-effect-datetime` |
| Constructing invalid models          | `conventions/no-unchecked-values`, `anti-slop/require-safety-comment-for-type-assertion`             |
| Unjustified type assertions          | `anti-slop/require-safety-comment-for-type-assertion`, `anti-slop/no-chained-type-assertions`        |
| Hand-written copies of Schema types  | `conventions/schema-derived-types`                                                                   |

## CQRS

| Category                                           | Enforced by                                                  |
| -------------------------------------------------- | ------------------------------------------------------------ |
| A Command does not call a Command                  | `conventions/transaction-boundaries`                         |
| A Query does not write                             | `conventions/queries-read-only`                              |
| A Reader does not write                            | `conventions/queries-read-only`                              |
| Shared response mappers do not write               | `conventions/queries-read-only`                              |
| Application files without a role suffix are listed | `test/repository/backend-layout.test.ts`                     |
| HTTP does not call infrastructure                  | `conventions/backend-imports`                                |
| HTTP does not use a Repository                     | `conventions/backend-imports`                                |
| Location of transactions                           | `conventions/transaction-boundaries`, `conventions/sql-text` |
| Names of exported operations                       | `conventions/operation-names`                                |

## Persistence

| Category                                     | Enforced by                                                                                 |
| -------------------------------------------- | ------------------------------------------------------------------------------------------- |
| No SQL in domain or commands                 | `conventions/backend-imports`, `conventions/backend-boundaries`                             |
| SQL only in persistence                      | `conventions/typed-sql`, `conventions/backend-boundaries`                                   |
| Safe parameters                              | `conventions/sql-text`                                                                      |
| Tables of other owners                       | `conventions/table-ownership`                                                               |
| Written tables are named through definitions | `conventions/table-ownership`                                                               |
| Locks and Readers                            | `conventions/locking-statements`                                                            |
| Manual transactions                          | `conventions/sql-text`, `conventions/transaction-boundaries`                                |
| Data returned by adapters                    | `conventions/typed-sql`, `conventions/flat-sql-selects`, `conventions/persistence-adapters` |

## Errors

| Category                             | Enforced by                                                                   |
| ------------------------------------ | ----------------------------------------------------------------------------- |
| Typed errors instead of thrown ones  | `conventions/no-defects-in-core`, `conventions/error-declarations`            |
| `TaggedError` declarations           | `conventions/error-declarations`                                              |
| No private cause in an HTTP contract | `conventions/error-declarations`                                              |
| Empty `catch`                        | `conventions/no-try-catch`, `conventions/no-swallowed-errors`                 |
| Unjustified ignoring of errors       | `conventions/no-swallowed-errors`                                             |
| Uninformative generic errors         | `conventions/error-declarations`, `effecttsgo/global-error-in-effect-failure` |
| Failures are not plain strings       | `conventions/error-declarations`                                              |
| Logging of errors and sensitive data | `conventions/logged-values`                                                   |

## Tests

| Category                                  | Enforced by                                                      |
| ----------------------------------------- | ---------------------------------------------------------------- |
| Location and names                        | `conventions/test-placement`                                     |
| Unit and integration tests are separate   | `conventions/test-placement`, `conventions/unit-test-boundaries` |
| No infrastructure in unit tests           | `conventions/unit-test-boundaries`                               |
| No module mocks, spies or faked globals   | `anti-slop/no-module-mocking`                                    |
| No `.only`                                | `conventions/no-focused-tests`                                   |
| `.skip` names an issue                    | `conventions/skipped-test-issue`                                 |
| No delays as synchronisation              | `conventions/no-test-delays`                                     |
| No clearing of shared data                | `conventions/no-global-cleanup`                                  |
| Wrong test doubles                        | `anti-slop/no-module-mocking`, `conventions/layer-registration`  |
| Tests without assertions                  | `conventions/test-assertions`                                    |
| Doubles of ports are named InMemory<Port> | `test/repository/test-files.test.ts`                             |
| Tests do not bypass the architecture      | `conventions/backend-imports`                                    |

## General code quality

| Category                           | Enforced by                                                                                            |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------ |
| No `any`                           | `typescript/no-explicit-any`                                                                           |
| `unknown` only where input arrives | `anti-slop/no-unknown-parameters`, `anti-slop/no-unknown-returns`, `anti-slop/no-unknown-type-aliases` |
| Unjustified assertions             | `anti-slop/require-safety-comment-for-type-assertion`, `anti-slop/no-widen-then-assert`                |
| No non-null assertions             | `conventions/no-unchecked-values`                                                                      |
| No dead code                       | `eslint/no-unused-vars`, `test/repository/dead-exports.test.ts`                                        |
| No debug statements                | `eslint/no-debugger`, `eslint/no-console`                                                              |
| No uncontrolled `console`          | `eslint/no-console`                                                                                    |
| `TODO` and `FIXME`                 | `conventions/comment-policy`                                                                           |

## Switching checks off

| Category                                           | Enforced by                                  |
| -------------------------------------------------- | -------------------------------------------- |
| Comments that disable lint, type or Effect checks  | `test/repository/disabled-checks.test.ts`    |
| Source files hidden by an ignore file              | `test/repository/disabled-checks.test.ts`    |
| Local lint configuration, ignored paths, overrides | `test/repository/lint-configuration.test.ts` |

Each of these tests states the accepted value, so a new exception is a visible edit of the test.

## Not checked automatically

A rule for these would be wrong too often to fail a build. Review covers them.

| Property                                                   | Why no reliable check exists                                                                                                             |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| An adapter returns a private model                         | Imports show which types a port may name, not whether an inferred structural type repeats a row.                                         |
| Needless abstractions and wrappers                         | Whether an indirection earns its place depends on its callers and on what is expected to change. Only fixed Effect forms are reported.   |
| Accidentally duplicated models                             | Two equal structures can be two concepts. Only a type written beside its own schema is reported.                                         |
| Vague variable and error names                             | Meaning is not visible in syntax. Service variables are the one name with a single right answer.                                         |
| A Policy that hides a write behind a function argument     | The function's effect is known only where it is supplied.                                                                                |
| Order of locks                                             | It is a property of the statements that run together. Concurrency tests cover it.                                                        |
| A catch-all that turns every failure into one typed error  | Whether the callers need to tell the failures apart is a design choice.                                                                  |
| Invalid values built without a cast or a disabled check    | TypeScript and Schema reject the rest; an unchecked rule between fields is a domain test.                                                |
| Non-null assertions in tests                               | A wrong one fails the test that holds it, so only production code is checked.                                                            |
| A secret logged under an unremarkable name                 | `conventions/logged-values` matches names such as `password`, `token` or `email`; a `value` or `code` cannot be told from an identifier. |
| A service returned by a method of its own port             | Whether a method result is the service needs types.                                                                                      |
| A drop through an imported or computed handler             | Only a handler written or declared in the same file shows that it does nothing.                                                          |
| A failure that is a string only through other values       | Only a literal and a constant declared as one are followed.                                                                              |
| An assertion helper that asserts nothing                   | The name `expect*` or `assert*` is trusted; following calls across files hid tests without assertions.                                   |
| A value logged through a function call or a computed key   | Only names and member paths say what a value is.                                                                                         |
| An error dropped by a handler declared elsewhere           | Only a handler written where it is used shows that it does nothing.                                                                      |
| A dynamically built table name or statement outside `sql`  | Its text is known only at run time.                                                                                                      |
| A global reached through a value passed around             | Only imports, aliases and member access are followed.                                                                                    |
| An assertion that cannot fail on a computed value          | Whether `expect(value).toBeDefined()` says anything depends on the test.                                                                 |
| A double of a port defined inside a test or under `XStubs` | A partial stub and a second implementation have the same shape; only file names are checked.                                             |

Unfinished work is allowed only as a marked `TODO:` or `TODO(#issue):` comment; `FIXME` and unmarked notes fail `conventions/comment-policy`.
