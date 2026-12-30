import { spawnSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { SecureRandom } from 'effect/crypto'
import { afterAll, beforeAll, expect, test } from 'vitest'

const root = fileURLToPath(new URL('../../../..', import.meta.url))
const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'inzpro-lint-')))
const name = `lint-probe-${SecureRandom.uuidV7Unsafe()}`
const local = `packages/tools/src/oxlint/${name}`

const featurePath = `apps/platform/src/features/${name.replaceAll('-', '')}`
const backend = 'packages/backend/src'
const gamification = `${backend}/modules/gamification`
const preparation = `${backend}/modules/preparation`
const probeName = `Probe${name.slice(-12)}`
const notifications = `${backend}/modules/notifications`
const runtime = `${backend}/runtime`
const testHelpers = `${backend}/testing`
const serviceName = `${probeName}Awards`
const sweep = `jobs/${probeName}SweepHandler`

type Probe = {
  readonly path: string
  readonly code: string
  readonly rules: ReadonlyArray<string>
}

const probes: ReadonlyArray<Probe> = [
  {
    path: `${local}/json.ts`,
    code: 'export const parse = (input: string) => {\n const value = JSON.parse(input)\n value.run()\n Math.abs(value)\n return value\n}\n',
    rules: [
      'no-unsafe-assignment',
      'no-unsafe-member-access',
      'no-unsafe-call',
      'no-unsafe-argument',
      'no-unsafe-return',
    ],
  },
  {
    path: `${gamification}/domain/${probeName}.test.ts`,
    code: "import { expect, it, vi } from 'vitest'\n\nit('keeps the value', () => {\n  vi.spyOn(console, 'log')\n\n  expect(1).toBe(1)\n})\n",
    rules: ['no-module-mocking'],
  },
  {
    path: `${gamification}/domain/${probeName}Missing.test.ts`,
    code: "import { it } from 'vitest'\nimport { SqlClient } from 'effect/sql'\n\nit.only('runs', () => {\n  setTimeout(SqlClient.make, 1)\n})\n\nit.skip('waits', () => {\n  sql`TRUNCATE users`\n})\n",
    rules: [
      'test-placement',
      'unit-test-boundaries',
      'no-focused-tests',
      'skipped-test-issue',
      'test-assertions',
      'no-test-delays',
      'no-global-cleanup',
    ],
  },
  {
    path: `${gamification}/application/${probeName}Command.ts`,
    code: 'export const run = () => 1\n',
    rules: ['operation-names'],
  },
  {
    path: `${gamification}/application/${probeName}Query.ts`,
    code: "import { execute } from './AwardCommand.js'\n\nexport const value = execute\n",
    rules: ['namespace-imports', 'operation-names'],
  },
  {
    path: `${gamification}/http/${probeName}PartHandlers.ts`,
    code: 'export const handlers = {}\n',
    rules: [],
  },
  {
    path: `${gamification}/http/${probeName}EmptyHandlers.ts`,
    code: 'export const value = 1\n',
    rules: ['operation-names'],
  },
  {
    path: `${gamification}/application/${probeName}Paths.ts`,
    code: "import { value } from '~backend/modules/gamification/domain/Streak.js'\n\nexport const streak = value\n",
    rules: ['backend-import-paths'],
  },
  {
    path: `${gamification}/application/${probeName}Names.ts`,
    code: "import { Effect } from 'effect'\n\nimport { Transaction } from '~backend/runtime/database/Transaction.js'\n\nexport const program = Effect.gen(function* () {\n  const tx = yield* Transaction\n\n  return tx\n})\n",
    rules: ['service-variable-names'],
  },
  {
    path: `${gamification}/application/${probeName}Effects.ts`,
    code: "import { Effect } from 'effect'\n\nexport const value = Effect.runSync(Effect.void)\n",
    rules: ['no-runtime-outside-boundaries'],
  },
  {
    path: `${gamification}/application/${probeName}Promises.ts`,
    code: 'export const load = async () => 1\n',
    rules: ['no-promises-in-core'],
  },
  {
    path: `${gamification}/application/${probeName}Dropped.ts`,
    code: "import { Effect } from 'effect'\n\nexport const value = Effect.ignore(Effect.void)\n",
    rules: ['no-swallowed-errors'],
  },
  {
    path: `${gamification}/application/${probeName}Unchecked.ts`,
    code: "import { Option } from 'effect'\n\nexport const value = Option.getOrThrow(Option.some(1))\n",
    rules: ['no-unchecked-values'],
  },
  {
    path: `${gamification}/application/${probeName}Forked.ts`,
    code: "import { Effect } from 'effect'\n\nexport const value = Effect.forkDetach(Effect.void)\n",
    rules: ['no-forks-outside-boundaries'],
  },
  {
    path: `${gamification}/domain/${probeName}Thrown.ts`,
    code: "export const check = () => {\n  throw new Error('no')\n}\n",
    rules: ['no-defects-in-core'],
  },
  {
    path: `${gamification}/domain/${probeName}Clock.ts`,
    code: "import { DateTime } from 'effect'\n\nexport const now = DateTime.now\n",
    rules: ['pure-domain'],
  },
  {
    path: `${gamification}/infrastructure/persistence/${probeName}LockStatements.ts`,
    code: 'export const statements = { findUser: sql`SELECT 1 FOR UPDATE`, begin: sql`BEGIN` }\n',
    rules: ['locking-statements', 'sql-text'],
  },
  {
    path: `${gamification}/application/${probeName}Logs.ts`,
    code: "import { Effect } from 'effect'\n\nexport const log = (email: string) => Effect.logInfo(email)\n\nconsole.log(log)\n",
    rules: ['logged-values', 'no-console'],
  },
  {
    path: `${gamification}/domain/${probeName}Errors.ts`,
    code: "import { Data } from 'effect'\n\nexport class Missing extends Data.TaggedError('Missing') {}\n",
    rules: ['error-declarations'],
  },
  {
    path: `packages/api-contracts/src/modules/${name}/errors.ts`,
    code: 'export const fields = { cause: 1 }\n',
    rules: ['error-declarations'],
  },
  {
    path: `${gamification}/domain/${probeName}.ts`,
    code: 'export const value = 1\n',
    rules: [],
  },
  {
    path: `${gamification}/public.ts`,
    code: `export { value } from './domain/${probeName}.js'\n`,
    rules: [],
  },
  {
    path: 'apps/worker/src/status.ts',
    code: 'export const value = 1\n',
    rules: [],
  },
  {
    path: `${gamification}/services/${probeName}.ts`,
    code: 'export const value = 1\n',
    rules: ['backend-file-roles'],
  },
  {
    path: `apps/worker/src/${probeName}.ts`,
    code: 'export const value = 1\n',
    rules: ['backend-file-roles'],
  },
  {
    path: `${gamification}/domain/${probeName}Import.ts`,
    code: "import type { Command } from '../application/AwardCommand.js'\n\nexport type Value = Command\n",
    rules: ['backend-imports'],
  },
  {
    path: `${backend}/modules/sources/public.ts`,
    code: "export * from './domain/Document.js'\n",
    rules: ['public-exports', 'no-reexports'],
  },
  {
    path: `${gamification}/infrastructure/persistence/${probeName}Statements.ts`,
    code: "import { users } from '~backend/database/tables/identity.js'\n\nexport const table = users\n",
    rules: ['table-ownership'],
  },
  {
    path: `${featurePath}/utils.ts`,
    code: 'export const value = 1\n',
    rules: ['file-roles'],
  },
  {
    path: `${featurePath}/utils/quiz/settings.ts`,
    code: 'export const value = 1\n',
    rules: ['file-roles'],
  },
  {
    path: `${featurePath}/components/quiz/QuizPage.tsx`,
    code: 'export const value = 1\n',
    rules: ['file-roles'],
  },
  {
    path: `${featurePath}/hooks/quiz/useNestedProbe.ts`,
    code: 'export const useNestedProbe = () => 1\n',
    rules: [],
  },
  {
    path: `packages/api-contracts/src/modules/${name}/endpoints/nested.ts`,
    code: "import { HttpApiEndpoint } from 'effect/http-api'; const endpoint = HttpApiEndpoint.post('Save', '/', { payload: Schema.Struct({ id: Uuid }) })",
    rules: ['request-schemas'],
  },
  {
    path: `packages/queries/src/modules/${name}/queries/quiz/checks.ts`,
    code: "import { effectInfiniteQueryOptions } from '~queries/lib/effect-query-options.js'; export const pathsQueryOptions = () => effectInfiniteQueryOptions(keys.paths(), Effect.succeed(1).pipe(Effect.as(2)))",
    rules: ['infinite-query-names', 'queries-wrap-actions'],
  },
  {
    path: `packages/domain/src/modules/${name}/quiz/check.ts`,
    code: "import { Schema } from 'effect'; export const Question = Schema.Struct({ count: Schema.Int })",
    rules: ['domain-vocabulary'],
  },

  {
    path: `${local}/comment-narration.ts`,
    code: '// The question card explains a missing session.\nexport const value = 1\n',
    rules: ['comment-policy'],
  },
  {
    path: `${local}/comment-fixture.ts`,
    code: 'export const value = "// The question card explains a missing session."\n',
    rules: [],
  },
  {
    path: `${local}/anti-slop.ts`,
    code: `import { join } from 'node:path'
export const value = join('a', 'b')
import { basename } from 'node:path'
export function label(flag: boolean) {
  const text = basename(value)
  if (flag) {
    console.log(text)
  }
  return text
}
export const labels = [1, 2].filter(Boolean).map(String)
`,
    rules: ['require-readable-spacing', 'first', 'no-array-filter-map'],
  },
  {
    path: `${local}/effect-syntax.ts`,
    code: `export const result = { _tag: 'Ready', value: 1 }

export const isReady = result._tag === 'Ready'
`,
    rules: ['no-manual-tagged-construction', 'no-manual-tag-comparison'],
  },
  {
    path: `${local}/floating-effect.ts`,
    code: `import { Effect } from 'effect'

Effect.log('not executed')
`,
    rules: ['floating-effect'],
  },
  {
    path: `${local}/clean.ts`,
    code: `import { Effect } from 'effect'

export const program = Effect.log('consumed')

export const labels = [1, 2].values().filter(Boolean).map(String).toArray()
`,
    rules: [],
  },
  {
    path: `${local}/runtime-cycle/a.ts`,
    code: 'export { b } from "./b.js"\nexport const a = 1\n',
    rules: ['no-cycle'],
  },
  {
    path: `${local}/runtime-cycle/b.ts`,
    code: 'export { a } from "./a.js"\nexport const b = 2\n',
    rules: ['no-cycle'],
  },
  {
    path: `${local}/type-cycle/a.ts`,
    code: 'import type { B } from "./b.js"\n\nexport type A = { next: B }\n',
    rules: ['no-cycle'],
  },
  {
    path: `${local}/type-cycle/b.ts`,
    code: 'import type { A } from "./a.js"\n\nexport type B = { next: A }\n',
    rules: ['no-cycle'],
  },
  {
    path: `${local}/guards/current.ts`,
    code: 'import { current } from "./api.js"\n\nexport const value = current()\n',
    rules: [],
  },
  {
    path: `${local}/guards/deprecated.ts`,
    code: 'import { legacy } from "./api.js"\n\nexport const value = legacy()\n',
    rules: ['no-deprecated'],
  },
  {
    path: `${local}/guards/reexport.ts`,
    code: 'export { current } from "./api.js"\n',
    rules: ['no-reexports'],
  },
  {
    path: `${local}/guards/indirect-reexport.ts`,
    code: 'import { current } from "./api.js"\n\nexport { current }\n',
    rules: ['no-reexports'],
  },
  {
    path: `packages/api-client/src/modules/${name}/sessions.ts`,
    code: "import { apiAction } from '~api-client/lib/api-action.js'; export const check = apiAction(api => api.HealthCheck.CheckHealth())",
    rules: ['api-client-contracts'],
  },
  {
    path: `packages/api-contracts/src/modules/${name}/api.ts`,
    code: "import { HttpApiEndpoint } from 'effect/http-api'; const endpoint = HttpApiEndpoint.post('Save', '/', { payload: Schema.Struct({ id: Uuid }) })",
    rules: ['request-schemas'],
  },
  {
    path: `packages/api-contracts/src/modules/${name}/oral-api.ts`,
    code: "import { HttpApiEndpoint } from 'effect/http-api'; const endpoint = HttpApiEndpoint.post('Save', '/', { payload: Schema.Struct({ id: Uuid }) })",
    rules: ['file-roles', 'request-schemas'],
  },
  {
    path: `packages/api-contracts/src/modules/${name}/nested/api.ts`,
    code: 'export const value = 1\n',
    rules: ['file-roles'],
  },
  {
    path: `packages/api-client/src/modules/${name}/sessions.test.ts`,
    code: 'export const value = 1\n',
    rules: [],
  },
  {
    path: `packages/queries/src/modules/${name}/queries/sessions.ts`,
    code: "import { effectInfiniteQueryOptions } from '~queries/lib/effect-query-options.js'; export const pathsQueryOptions = () => effectInfiniteQueryOptions(keys.paths(), Effect.succeed(1).pipe(Effect.as(2)))",
    rules: ['infinite-query-names', 'queries-wrap-actions'],
  },
  {
    path: `packages/queries/src/modules/${name}/keys.ts`,
    code: 'export const probeKeys = { all: ["probe"] as const }\n',
    rules: [],
  },
  {
    path: `packages/domain/src/modules/${name}/answer.ts`,
    code: "export const AnswerId = Schema.String.check(Schema.isUUID()).pipe(Schema.brand('AnswerId'))",
    rules: ['domain-identifiers'],
  },
  {
    path: `${local}/camelCase.ts`,
    code: 'export const value = 1\n',
    rules: ['filename-case'],
  },
  {
    path: `${local}/Naming/value.ts`,
    code: 'export const value = 1\n',
    rules: ['directory-names'],
  },
  {
    path: `${featurePath}/components/ProbeCard.tsx`,
    code: 'export const value = 1\n',
    rules: [],
  },
  {
    path: `${featurePath}/components/VerifyOTPProbe.tsx`,
    code: 'export const value = 1\n',
    rules: [],
  },
  {
    path: `${featurePath}/components/probe-card.tsx`,
    code: 'export const value = 1\n',
    rules: ['filename-case'],
  },
  {
    path: `${featurePath}/hooks/useProbe.ts`,
    code: 'export const useProbe = () => 1\n',
    rules: [],
  },
  {
    path: `${preparation}/application/${probeName}Command.ts`,
    code: "import { StudyReader } from '~backend/modules/written-study/application/StudyReader.js'\n\nexport const reader = StudyReader\nexport const save = Effect.gen(run)\n",
    rules: ['operation-names'],
  },
  {
    path: `${preparation}/application/${probeName}Helpers.ts`,
    code: 'export const rows = sql`SELECT id FROM users`\n',
    rules: ['backend-boundaries'],
  },
  {
    path: `${preparation}/application/${probeName}Service.ts`,
    code: "import { PreparationRepository } from './PreparationRepository.js'\nimport { Transaction } from '~backend/runtime/database/Transaction.js'\n\nexport const value = [PreparationRepository, Transaction]\n",
    rules: ['transaction-boundaries'],
  },
  {
    path: `${preparation}/application/${probeName}Query.ts`,
    code: `import { value } from './${probeName}Service.js'\n\nexport const read = value\n`,
    rules: ['queries-read-only'],
  },
  {
    path: `${preparation}/application/${probeName}Names.ts`,
    code: "import { Effect } from 'effect'\n\nimport { StudyRepository } from './StudyRepository.js'\n\nexport const program = Effect.gen(function* () {\n  const repo = yield* StudyRepository\n\n  return repo\n})\n",
    rules: ['service-variable-names'],
  },
  {
    path: `${preparation}/domain/${probeName}Rules.ts`,
    code: "import { Effect } from 'effect'\n\nexport type Goal = { readonly createdAt: string }\n\nexport const missing = Effect.die('missing')\n",
    rules: ['no-defects-in-core', 'date-boundaries'],
  },
  {
    path: `${preparation}/domain/${probeName}Model.ts`,
    code: 'export const value = 1\n',
    rules: [],
  },
  {
    path: `${preparation}/infrastructure/Sql${probeName}Reader.ts`,
    code: 'export const query = sql`SELECT 1`\n',
    rules: ['typed-sql'],
  },
  {
    path: `${preparation}/infrastructure/Sql${probeName}Repository.ts`,
    code: `import { Effect, Layer } from 'effect'\n\nimport { rule } from '../domain/${probeName}Rules.js'\n\nexport const layer = Layer.effect(ProbeRepository, Effect.succeed(rule))\n`,
    rules: ['persistence-adapters'],
  },
  {
    path: `${preparation}/infrastructure/${probeName}Statements.ts`,
    code: "export const insert = sql`INSERT INTO ${notes} VALUES ('fixed')`\nexport const nested = sql`SELECT json_agg(${notes.id}) FROM ${notes}`\nexport const statements = { paginateNotes: makeQuery(sql) }\n",
    rules: ['statement-writes', 'flat-sql-selects', 'paginated-queries'],
  },
  {
    path: `${backend}/database/Sql${probeName}Repository.ts`,
    code: 'export const value = 1\n',
    rules: ['file-roles'],
  },
  {
    path: `${backend}/runtime/database/Transaction.ts`,
    code: "export const value = sql`SELECT json_build_object('a', 1)`\n",
    rules: ['flat-sql-selects'],
  },
  {
    path: `${backend}/layers.ts`,
    code: 'export const value = 1\n',
    rules: ['layer-registration'],
  },
  {
    path: `${gamification}/http/Shared${probeName}ResponseMapper.ts`,
    code: "import { rewardValue } from '~backend/modules/notifications/public.js'\n\nexport const value = rewardValue\n",
    rules: [],
  },
  {
    path: `${gamification}/http/${probeName}SharingResponseMapper.ts`,
    code: `import * as Shared${probeName}ResponseMapper from '~backend/modules/notifications/http/Shared${probeName}ResponseMapper.js'\n\nexport const shared = Shared${probeName}ResponseMapper.value\n`,
    rules: [],
  },
  {
    path: `${gamification}/http/${probeName}ReachingResponseMapper.ts`,
    code: `import * as ${probeName}ResponseMapper from '~backend/modules/notifications/http/${probeName}ResponseMapper.js'\n\nexport const own = ${probeName}ResponseMapper.value\n`,
    rules: ['backend-imports'],
  },
  {
    path: `${gamification}/application/${probeName}WireQuery.ts`,
    code: `import * as Shared${probeName}ResponseMapper from '~backend/modules/notifications/http/Shared${probeName}ResponseMapper.js'\n\nexport const shared = Shared${probeName}ResponseMapper.value\n`,
    rules: ['backend-imports'],
  },
  {
    path: `apps/worker/src/layers.ts`,
    code: 'export const rows = sql`SELECT id FROM users`\n',
    rules: ['backend-boundaries'],
  },
  {
    path: `apps/platform/src/routes/${name}.tsx`,
    code: "export const Route = createFileRoute('/probe')({ component: ProbePage })\n",
    rules: ['route-head'],
  },
  {
    path: `${featurePath}/components/SuspenseProbe.tsx`,
    code: "import { SuspenseQuery } from '@inzpro/ui/components/containers/suspense-query-boundary'\n\nexport const probe = SuspenseQuery\n",
    rules: ['app-suspense-boundary'],
  },
  {
    path: `${featurePath}/components/FormattingProbe.tsx`,
    code: "export const label = (total: number) => total.toLocaleString('pl-PL')\n",
    rules: ['shared-formatting'],
  },
  {
    path: `${gamification}/application/${probeName}Rewarding.ts`,
    code: "import { awardReward } from '~backend/modules/notifications/public.js'\n\nexport const reward = awardReward\n",
    rules: ['transaction-boundaries'],
  },
  {
    path: `${gamification}/application/${probeName}Valuing.ts`,
    code: "import { rewardValue } from '~backend/modules/notifications/public.js'\n\nexport const value = rewardValue\n",
    rules: [],
  },
  {
    path: `${gamification}/application/${probeName}Wiring.ts`,
    code: "import { Effect, Layer } from 'effect'\n\nexport const layer = Layer.effectDiscard(Effect.void)\n",
    rules: ['effect-layers'],
  },
  {
    path: `${gamification}/application/${serviceName}.ts`,
    code: `import { Context, Effect, Layer } from 'effect'

export class ${serviceName} extends Context.Service<
  ${serviceName},
  { readonly total: Effect.Effect<number> }
>()('backend/gamification/${serviceName}') {
  static readonly layer = Layer.succeed(
    ${serviceName},
    ${serviceName}.of({ total: Effect.succeed(1) }),
  )
}
`,
    rules: [],
  },
  {
    path: `${gamification}/application/${probeName}UntracedQuery.ts`,
    code: "import { Effect } from 'effect'\n\nexport const execute = (id: string) => Effect.succeed(id)\n",
    rules: ['traced-backend-operations'],
  },
  {
    path: `${gamification}/application/${probeName}LookupQuery.ts`,
    code: `import { Effect } from 'effect'

import { total } from './${probeName}Reader.js'

export const execute = Effect.fn('Gamification.${probeName}LookupQuery.execute')(function* () {
  return yield* total
})
`,
    rules: [],
  },
  {
    path: `${gamification}/application/${probeName}ScheduleQuery.ts`,
    code: `import { schedule } from './${probeName}Scheduler.js'\n\nexport const value = schedule\n`,
    rules: ['queries-read-only'],
  },
  {
    path: `${gamification}/infrastructure/persistence/Sql${probeName}WritingReader.ts`,
    code: `import { addStreak } from './${probeName}StreakWriteStatements.js'\n\nexport const layer = addStreak\n`,
    rules: ['queries-read-only'],
  },
  {
    path: `${gamification}/infrastructure/persistence/Sql${probeName}StreakReader.ts`,
    code: `import { findStreak } from './${probeName}StreakStatements.js'\n\nexport const layer = findStreak\n`,
    rules: [],
  },
  {
    path: `${gamification}/infrastructure/persistence/Sql${probeName}AwardRepository.ts`,
    code: `import { award } from '../../domain/${probeName}Policy.js'\n\nexport const layer = award\n`,
    rules: ['persistence-adapters'],
  },
  {
    path: `${gamification}/infrastructure/persistence/Sql${probeName}LimitRepository.ts`,
    code: `import { limit } from '../../domain/${probeName}Limits.js'\n\nexport const layer = limit\n`,
    rules: [],
  },
  {
    path: `${runtime}/jobs/${probeName}Statements.ts`,
    code: "export const insert = sql`INSERT INTO ${notes} VALUES ('fixed')`\nexport const nested = sql`SELECT json_agg(${notes.id}) FROM ${notes}`\n",
    rules: ['statement-writes', 'flat-sql-selects'],
  },
  {
    path: `${runtime}/jobs/${probeName}Reader.ts`,
    code: 'export const query = sql`SELECT 1`\n',
    rules: ['typed-sql'],
  },
  {
    path: `${runtime}/storage/${probeName}Statements.ts`,
    code: `import { UploadRejected } from './${probeName}Errors.js'\n\nexport const rejected = UploadRejected\n`,
    rules: ['persistence-adapters'],
  },
  {
    path: `${runtime}/jobs/JobQueue.ts`,
    code: `import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export const announce = Effect.fn('Jobs.JobQueue.announce')(function* (
  notify: Effect.Effect<void>,
) {
  const sql = yield* SqlClient.SqlClient

  yield* sql.afterCommit(notify)
})
`,
    rules: [],
  },
  {
    path: `${runtime}/jobs/${probeName}Announcer.ts`,
    code: "import { Effect } from 'effect'\n\nexport const announced = Effect.void.pipe(Effect.withSpan('Announcer.announce'))\n",
    rules: ['span-names'],
  },
  {
    path: `${gamification}/domain/${probeName}Stored.test.ts`,
    code: `import { expect, it } from 'vitest'

import { database } from '~backend/testing/${probeName}Database.js'

it('reads', () => {
  expect(database).toBeDefined()
})
`,
    rules: ['unit-test-boundaries'],
  },
  {
    path: `${gamification}/domain/${probeName}Plain.test.ts`,
    code: `import { expect, it } from 'vitest'

import { plain } from '~backend/testing/${probeName}Values.js'

it('reads', () => {
  expect(plain).toBe(1)
})
`,
    rules: [],
  },
  {
    path: `${gamification}/application/${probeName}Repeating.ts`,
    code: "import { Effect, Scope } from 'effect'\n\nexport const run = Effect.retry(Scope.make(), { times: 2 })\n",
    rules: ['no-retries-outside-boundaries', 'no-manual-scopes'],
  },
  {
    path: `${gamification}/infrastructure/persistence/${probeName}ClockStatements.ts`,
    code: "import { DateTime } from 'effect'\n\nexport const stamp = DateTime.now\n",
    rules: ['clock-boundaries'],
  },
  {
    path: `${gamification}/domain/${probeName}Shape.ts`,
    code: "import { Schema } from 'effect'\n\nexport const Shape = Schema.Struct({ userId: Schema.String })\n\nexport type Shape = { readonly userId: string }\n",
    rules: ['schema-derived-types', 'domain-identifiers'],
  },
  {
    path: `${gamification}/http/${probeName}Handlers.ts`,
    code: "export const load = async () => new Error('failed')\n",
    rules: ['no-promises-in-core', 'error-declarations'],
  },
  {
    path: `${featurePath}/components/${probeName}Console.tsx`,
    code: "export const report = () => console.log('value')\n",
    rules: ['no-console'],
  },
]

const deprecatedApi = {
  path: `${local}/guards/api.ts`,
  code: '/** @deprecated Use current instead. */\nexport function legacy() { return 1 }\n\nexport function current() { return 1 }\n',
}

const supportingFiles = [
  deprecatedApi,
  {
    path: `${gamification}/application/${probeName}Reader.ts`,
    code: "import { Effect } from 'effect'\nexport const total = Effect.succeed(1)\n",
  },
  { path: `${gamification}/domain/${probeName}Limits.ts`, code: 'export const limit = 10\n' },
  { path: `${backend}/worker.ts`, code: 'export const value = 1\n' },
  { path: `${backend}/http.ts`, code: 'export const value = 1\n' },
  {
    path: `${notifications}/public.ts`,
    code: `export { awardReward } from './application/${probeName}AwardCommand.js'\nexport { rewardValue } from './domain/${probeName}Value.js'\n`,
  },
  {
    path: `${notifications}/application/${probeName}AwardCommand.ts`,
    code: 'export const awardReward = 1\n',
  },
  { path: `${notifications}/domain/${probeName}Value.ts`, code: 'export const rewardValue = 1\n' },
  {
    path: `${notifications}/http/Shared${probeName}ResponseMapper.ts`,
    code: 'export const value = 1\n',
  },
  {
    path: `${notifications}/http/${probeName}ResponseMapper.ts`,
    code: 'export const value = 1\n',
  },
  { path: `${notifications}/${sweep}.ts`, code: 'export const handle = 1\n' },
  {
    path: `${notifications}/layers.ts`,
    code: `import * as Sweep from './${sweep}.js'\n\nexport const consume = Sweep.handle\n`,
  },
  { path: `${gamification}/${sweep}.ts`, code: 'export const handle = 1\n' },
  {
    path: `${gamification}/infrastructure/persistence/${probeName}StreakStatements.ts`,
    code: 'declare const sql: (strings: TemplateStringsArray) => string\nexport const findStreak = sql`SELECT 1`\n',
  },
  {
    path: `${gamification}/infrastructure/persistence/${probeName}StreakWriteStatements.ts`,
    code: 'export const addStreak = sql`INSERT INTO streaks DEFAULT VALUES`\n',
  },
  {
    path: `${testHelpers}/${probeName}Database.ts`,
    code: "import { SqlClient } from 'effect/sql'\n\nexport const database = SqlClient.make\n",
  },
  { path: `${testHelpers}/${probeName}Values.ts`, code: 'export const plain = 1\n' },
  { path: `${gamification}/domain/${probeName}Stored.ts`, code: 'export const value = 1\n' },
  { path: `${gamification}/domain/${probeName}Plain.ts`, code: 'export const value = 1\n' },
]

type Report = {
  readonly diagnostics: ReadonlyArray<{
    readonly code: string
    readonly filename: string
    readonly message: string
  }>
}

const reported = new Map<string, Array<string>>()
const layerMessages: Array<string> = []

beforeAll(() => {
  symlinkSync(join(root, 'node_modules'), join(scratch, 'node_modules'), 'dir')
  writeFileSync(join(scratch, 'package.json'), JSON.stringify({ private: true, type: 'module' }))

  const config = readFileSync(join(root, '.oxlintrc.json'), 'utf8')
    .replaceAll('"./node_modules/', `"${root}node_modules/`)
    .replaceAll('"./packages/tools/', `"${root}packages/tools/`)

  writeFileSync(join(scratch, '.oxlintrc.json'), config)

  for (const workspace of [
    'packages/tools',
    'packages/api-client',
    'packages/api-contracts',
    'packages/queries',
    'packages/domain',
    'packages/backend',
    'apps/platform',
    'apps/api',
    'apps/worker',
  ]) {
    mkdirSync(join(scratch, workspace), { recursive: true })
    writeFileSync(
      join(scratch, workspace, 'package.json'),
      JSON.stringify({ name: `@inzpro/${workspace.split('/').at(-1)}`, type: 'module' }),
    )
  }

  writeFileSync(
    join(scratch, 'tsconfig.json'),
    JSON.stringify({
      extends: join(root, 'packages/tools/tsconfig/effect.json'),
      compilerOptions: {
        target: 'ESNext',
        module: 'NodeNext',
        moduleResolution: 'NodeNext',
        strict: true,
        noEmit: true,
        skipLibCheck: true,
        jsx: 'react-jsx',
        lib: ['ESNext', 'DOM'],
        types: ['node'],
        paths: {
          '~tools/*': ['./packages/tools/src/*'],
          '~api-client/*': ['./packages/api-client/src/*'],
          '~api-contracts/*': ['./packages/api-contracts/src/*'],
          '~queries/*': ['./packages/queries/src/*'],
          '~domain/*': ['./packages/domain/src/*'],
          '~api/*': ['./apps/api/src/*'],
          '~backend/*': ['./packages/backend/src/*'],
          '~platform/*': ['./apps/platform/src/*'],
        },
      },
      include: ['apps/**/*.ts', 'apps/**/*.tsx', 'packages/**/*.ts', 'packages/**/*.tsx'],
    }),
  )

  for (const file of [...probes, ...supportingFiles]) {
    mkdirSync(dirname(join(scratch, file.path)), { recursive: true })
    writeFileSync(join(scratch, file.path), file.code)
  }

  const result = spawnSync(
    join(root, 'node_modules/.bin/effect-tsgo'),
    [
      'oxlint',
      '--type-aware',
      '--config',
      join(scratch, '.oxlintrc.json'),
      '--format',
      'json',
      ...probes.map(probe => probe.path),
    ],
    { cwd: scratch, encoding: 'utf8', timeout: 30_000 },
  )

  if (result.error !== undefined) {
    throw result.error
  }

  // SAFETY: oxlint's JSON formatter prints one object with a diagnostics array.
  const report = JSON.parse(result.stdout) as Report

  for (const { code, filename, message } of report.diagnostics) {
    reported.set(filename, [...(reported.get(filename) ?? []), code])

    if (code.includes('(layer-registration)')) {
      layerMessages.push(message)
    }
  }
}, 60_000)

afterAll(() => {
  rmSync(scratch, { recursive: true, force: true })
})

test.each(probes.map(probe => [probe.path.replace(name, 'probe'), probe] as const))(
  '%s',
  (_, probe) => {
    const codes = reported.get(probe.path) ?? []

    if (probe.rules.length === 0) {
      expect(codes).toEqual([])
    }

    for (const rule of probe.rules) {
      expect(
        codes.some(code => code.includes(`(${rule})`)),
        codes.join('\n'),
      ).toBe(true)
    }

    expect(readFileSync(join(scratch, probe.path), 'utf8'), 'Lint must not modify the source').toBe(
      probe.code,
    )
  },
)

test('checks the layer graph of backend modules', () => {
  const registry = 'modules/gamification/layers.ts'
  const unregistered = `Register modules/gamification/${sweep}.ts exactly once in ${registry}`

  expect(layerMessages).toContain(unregistered)
  expect(layerMessages.join('\n')).not.toContain(`Register modules/notifications/${sweep}.ts`)
})

test('discovers untracked role violations when linting a directory', () => {
  const result = spawnSync(
    join(root, 'node_modules/.bin/effect-tsgo'),
    [
      'oxlint',
      '--config',
      join(scratch, '.oxlintrc.json'),
      '--format',
      'json',
      `packages/api-contracts/src/modules/${name}`,
    ],
    { cwd: scratch, encoding: 'utf8', timeout: 30_000 },
  )

  expect(result.error).toBeUndefined()
  expect(result.status).toBe(1)
  expect(result.stdout).toContain('oral-api.ts')
  expect(result.stdout).toContain('(file-roles)')
})
