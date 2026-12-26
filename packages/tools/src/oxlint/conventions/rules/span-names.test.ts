import { RuleTester } from 'oxlint/plugins-dev'

import { spanNamesRule } from './span-names.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })

const backend = '/repo/packages/backend/src'
const command = `${backend}/modules/written-study/application/session/EndStudySessionCommand.ts`
const workflow = `${backend}/workflows/account-deletion/application/DeleteAccountCommand.ts`
const runtime = `${backend}/runtime/jobs/JobQueue.ts`
const runtimeRoot = `${backend}/runtime/InfrastructureError.ts`
const database = `${backend}/runtime/database/Transaction.ts`
const seed = `${backend}/seed/Admin.ts`
const fixture = `${backend}/modules/sources/testing/SourceWorld.ts`
const api = '/repo/apps/api/src/server.ts'
const worker = '/repo/apps/worker/src/status.ts'

const fn = (name: string) => `const run = Effect.fn('${name}')(function* () {})`

const misnamed = { messageId: 'misnamed' }
const repeated = { messageId: 'repeated' }

tester.run('conventions/span-names', spanNamesRule, {
  valid: [
    { filename: command, code: fn('WrittenStudy.EndStudySessionCommand.execute') },
    { filename: workflow, code: fn('AccountDeletion.DeleteAccountCommand.execute') },
    {
      filename: runtime,
      code: "const offer = Effect.fn('Jobs.JobQueue.offer', { attributes })(function* () {})",
    },
    {
      filename: runtime,
      code: "const run = job.pipe(Effect.withSpan('Jobs.JobQueue.process', { kind: 'consumer' }))",
    },
    { filename: runtime, code: "const run = Effect.withSpan(job, 'Jobs.JobQueue.process')" },
    { filename: runtimeRoot, code: fn('Runtime.InfrastructureError.wrap') },
    { filename: database, code: fn('Database.Transaction.run') },
    { filename: seed, code: fn('Seed.Admin.seedAdmin') },
    { filename: fixture, code: fn('Sources.SourceWorld.storedPdf') },
    { filename: api, code: fn('Api.server.start') },
    { filename: worker, code: fn('Worker.status.report') },
    { filename: command, code: 'const run = Effect.fn(function* () {})' },
    { filename: command, code: 'const run = Effect.fnUntraced(function* () {})' },
    { filename: command, code: "const run = load.pipe(Effect.withLogSpan('load'))" },
    { filename: command.replace('.ts', '.test.ts'), code: fn('Test.job') },
    { filename: '/repo/packages/auth/src/user-name.ts', code: fn('generateUserName') },
  ],
  invalid: [
    ...[
      'EndStudySessionCommand.execute',
      'OralStudy.EndStudySessionCommand.execute',
      'WrittenStudy.EndStudySession.execute',
      'WrittenStudy.EndStudySessionCommand',
      'WrittenStudy.EndStudySessionCommand.session.execute',
      'written-study.EndStudySessionCommand.execute',
    ].map(name => ({ filename: command, code: fn(name), errors: [misnamed] })),
    { filename: command, code: 'const run = Effect.fn(name)(operation)', errors: [misnamed] },
    {
      filename: command,
      code: 'const run = Effect.fn(`${owner}.execute`)(operation)',
      errors: [misnamed],
    },
    {
      filename: command,
      code: "const run = load.pipe(Effect.withSpan('load'))",
      errors: [misnamed],
    },
    {
      filename: command,
      code: 'const run = load.pipe(Effect.withSpan(name))',
      errors: [misnamed],
    },
    {
      filename: runtime,
      code: "const run = Effect.useSpan('JobQueue.process', () => job)",
      errors: [misnamed],
    },
    { filename: database, code: "const live = Layer.withSpan('database')", errors: [misnamed] },
    {
      filename: database,
      code: "const run = Stream.withSpan(rows, 'Transaction.rows')",
      errors: [misnamed],
    },
    {
      filename: runtime,
      code: `${fn('Jobs.JobQueue.offer')}; job.pipe(Effect.withSpan('Jobs.JobQueue.offer'))`,
      errors: [repeated],
    },
  ],
})
