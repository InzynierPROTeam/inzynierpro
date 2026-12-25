import { fileURLToPath } from 'node:url'

import { RuleTester } from 'oxlint/plugins-dev'

import { legacyModules } from '../../architecture-policy.ts'
import { noFocusedTestsRule } from './no-focused-tests.ts'
import { noGlobalCleanupRule } from './no-global-cleanup.ts'
import { noTestDelaysRule } from './no-test-delays.ts'
import { scratchBackend } from './scratch-backend.ts'
import { skippedTestIssueRule } from './skipped-test-issue.ts'
import { testAssertionsRule } from './test-assertions.ts'
import { unitTestBoundariesRule } from './unit-test-boundaries.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const [legacy = ''] = legacyModules

const module = '/repo/packages/backend/src/modules/gamification'
const unit = `${module}/application/AwardCommand.test.ts`
const integration = `${module}/application/AwardCommand.integration.test.ts`
const fixtures = `${module}/testing/XpFixtures.ts`
const production = `${module}/application/AwardCommand.ts`
const legacyTest = `/repo/packages/backend/src/modules/${legacy}/http/old.test.ts`
const oldApiTest = '/repo/packages/backend/src/modules/material-updates/http/Onboarding.test.ts'

const elsewhere = (code: string) =>
  [production, legacyTest, oldApiTest].map(filename => ({ filename, code }))

const passing = (code: string) => ({ filename: unit, code })

const failing = (code: string, messageId: string, filename = unit) => ({
  filename,
  code,
  errors: [{ messageId }],
})

tester.run('conventions/no-focused-tests', noFocusedTestsRule, {
  valid: [
    passing("it('a', fn)"),
    passing('store.only()'),
    passing("it('a', { only: false }, fn)"),
    ...elsewhere("it.only('a', fn)"),
  ],
  invalid: [
    failing("it.only('a', fn)", 'focused'),
    failing("describe.only('a', fn)", 'focused'),
    failing("it.effect.only('a', fn)", 'focused'),
    failing("test.only.each(rows)('a', fn)", 'focused'),
    failing("it('a', { only: true }, fn)", 'focused'),
  ],
})

tester.run('conventions/skipped-test-issue', skippedTestIssueRule, {
  valid: [
    passing("it('a', fn)"),
    passing("it.skip('saves a draft (#123)', fn)"),
    passing("it.effect.skip('saves a draft #123', fn)"),
    passing('describe.skip(`drafts #12`, fn)'),
    passing("it.skipIf(slow)('saves a draft', fn)"),
    passing("it.effect.runIf(process.env.CI)('saves a draft', fn)"),
    passing("it.skipIf(true)('saves a draft (#4)', fn)"),
    passing('context.skip()'),
    ...elsewhere("it.skip('a', fn)"),
  ],
  invalid: [
    failing("it.skip('saves a draft', fn)", 'issue'),
    failing("it.todo('saves a draft')", 'issue'),
    failing('describe.skip(name, fn)', 'issue'),
    failing("it.effect.skipIf(true)('saves a draft', fn)", 'issue'),
    failing("test.runIf(false)('saves a draft', fn)", 'issue'),
    failing("it('saves a draft', { skip: true }, fn)", 'issue'),
  ],
})

tester.run('conventions/test-assertions', testAssertionsRule, {
  valid: [
    passing("it('a', () => { expect(value).toBe(1) })"),
    passing("it.effect('a', () => Effect.gen(function* () { assert.strictEqual(a, 1) }))"),
    passing("it('a', () => expectConflict(result))"),
    passing("it.each(rows)('a', row => { expect(row).toBe(1) })"),
    passing(
      "import { deepStrictEqual } from '@effect/vitest/utils'; it('a', () => deepStrictEqual(a, b))",
    ),
    passing("describe('a', () => { it('b', () => { expect(one).toBe(1) }) })"),
    passing("it('a', () => assert.fail('unreachable'))"),
    passing("integration(it => { it.effect('a', () => assertSaved()) })"),
    passing("it.layer(layer)('a', it => {})"),
    passing("it('a', runScenario)"),
    passing("it.todo('a')"),
    ...elsewhere("it('a', () => {})"),
  ],
  invalid: [
    failing("it('a', () => { run() })", 'assertion'),
    failing("it('a', () => { expect(true).toBe(true) })", 'assertion'),
    failing("it('a', () => { expect(run()) })", 'assertion'),
    failing("it('a', () => { expect.hasAssertions(); run() })", 'assertion'),
    failing("it('a', () => { assert(true) })", 'assertion'),
    failing("it('a', () => { assert.strictEqual(1, 1) })", 'assertion'),
    failing("const verify = () => expect(saved).toBe(1); it('a', () => verify())", 'assertion'),
    failing("it('a', () => { expectedNotification() })", 'assertion'),
    failing("it('a', () => { build(expected) })", 'assertion'),
    failing("it.effect('a', () => Effect.gen(function* () { yield* run }))", 'assertion'),
    failing("test.each(rows)('a', row => run(row))", 'assertion'),
    failing("it.prop('a', [Schema.Int], ([value]) => { run(value) })", 'assertion'),
    {
      filename: unit,
      code: "it('a', () => {}); it('b', () => { expect(one).toBe(1) })",
      errors: [{ messageId: 'assertion' }],
    },
  ],
})

tester.run('conventions/no-test-delays', noTestDelaysRule, {
  valid: [
    passing('TestClock.adjust(duration)'),
    passing('Schedule.delayed(schedule)'),
    ...elsewhere('Effect.sleep(duration)'),
  ],
  invalid: [
    failing('setTimeout(resolve, 10)', 'delay'),
    failing('globalThis.setTimeout(resolve, 10)', 'delay'),
    failing('Effect.sleep(duration)', 'delay'),
    failing('Effect.delay(program, duration)', 'delay'),
    failing('sleep(10)', 'delay', integration),
    failing('setInterval(poll, 10)', 'delay', fixtures),
    failing("import { setTimeout as wait } from 'node:timers/promises'", 'delay'),
  ],
})

tester.run('conventions/no-global-cleanup', noGlobalCleanupRule, {
  valid: [
    passing('sql`DELETE FROM ${users} WHERE ${users.id} = ${id}`'),
    passing('sql`SELECT 1 FROM users`'),
    passing("it('delete from the list removes it', fn)"),
    ...elsewhere('sql`TRUNCATE users`'),
  ],
  invalid: [
    failing('sql`TRUNCATE ${users} CASCADE`', 'cleanup'),
    failing('sql`DELETE FROM ${users}`', 'cleanup', fixtures),
    failing('sql`\n  delete from users\n`', 'cleanup', integration),
    failing("sql.unsafe('DELETE FROM users')", 'cleanup'),
    failing('sql`WITH old AS (SELECT 1) DELETE FROM users`', 'cleanup', integration),
  ],
})

const from = (specifier: string) => `import { value } from '${specifier}'`

const realUnit = fileURLToPath(
  new URL(
    '../../../../../../packages/backend/src/modules/mock-exams/domain/RetryPolicy.test.ts',
    import.meta.url,
  ),
)

const queueHelpers = scratchBackend({
  'modules/sample/testing/StartedQueue.ts':
    "import { makeJobQueue } from '~backend/runtime/jobs/JobQueue.js'\n",
  'modules/sample/testing/SkippedJob.ts':
    "import { jobSkipped } from '~backend/runtime/jobs/JobQueue.js'\n",
})

const usingQueueHelper = (name: string) => ({
  filename: queueHelpers('modules/sample/application/SaveCommand.test.ts'),
  code: from(`../testing/${name}.js`),
})

tester.run('conventions/unit-test-boundaries', unitTestBoundariesRule, {
  valid: [
    usingQueueHelper('SkippedJob'),
    { filename: realUnit, code: from('../testing/AttemptFixtures.js') },
    { filename: realUnit, code: from('~backend/testing/ImageFixtures.js') },
    { filename: realUnit, code: from('~backend/testing/BusinessClock.js') },
    { filename: unit, code: "import { HttpServer } from 'effect/http'" },
    passing(from('./AwardCommand.js')),
    passing(from('../testing/InMemoryXpRepository.js')),
    passing(from('~backend/database/Transaction.js')),
    passing(from('effect/testing')),
    passing(from('effect/http-api')),
    passing("import { jobSkipped } from '~backend/runtime/jobs/JobQueue.js'"),
    { filename: integration, code: from('effect/sql') },
    { filename: fixtures, code: from('effect/sql') },
    { filename: legacyTest, code: from('effect/sql') },
    { filename: oldApiTest, code: from('effect/sql') },
  ],
  invalid: [
    { ...usingQueueHelper('StartedQueue'), errors: [{ messageId: 'infrastructure' }] },
    failing(from('effect/sql'), 'infrastructure'),
    failing(from('@inzpro/db'), 'infrastructure'),
    failing(from('@inzpro/redis'), 'infrastructure'),
    failing(from('@effect/platform-node'), 'infrastructure'),
    failing(from('node:http'), 'infrastructure'),
    failing(from('effect/http/FetchHttpClient'), 'infrastructure'),
    failing(from('@inzpro/auth'), 'infrastructure'),
    failing("import { makeJobQueue } from '~backend/runtime/jobs/JobQueue.js'", 'infrastructure'),
    failing(from('../http/XpHandlers.js'), 'infrastructure'),
    failing("const queue = await import('~backend/runtime/jobs/JobQueue.js')", 'infrastructure'),
    failing(from('../infrastructure/persistence/SqlXpReader.js'), 'infrastructure'),
    failing(from('../infrastructure/persistence/XpStatements.js'), 'infrastructure'),
    failing(from('~backend/database/Migrator.js'), 'infrastructure'),
    failing(from('~backend/database/tables/identity.js'), 'infrastructure'),
    failing(from('~backend/testing/SharedApi.js'), 'infrastructure'),
    failing(from('~backend/runtime/http/HttpApplication.js'), 'infrastructure'),
    ...[
      'DatabaseLayer',
      'TestRedis',
      'TestBucket',
      'OnTestDatabase',
      'SeededCatalogue',
      'ExamContent',
      'KeepSharedApi',
    ].map(helper => ({
      filename: realUnit,
      code: from(`~backend/testing/${helper}.js`),
      errors: [{ messageId: 'infrastructure' }],
    })),
    {
      filename: realUnit,
      code: from('~backend/modules/notifications/testing/NotificationFixtures.js'),
      errors: [{ messageId: 'infrastructure' }],
    },
  ],
})
