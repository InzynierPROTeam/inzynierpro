import { RuleTester } from 'oxlint/plugins-dev'

import { noSwallowedErrorsRule } from './no-swallowed-errors.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'swallowed' }
const file = (path: string) => `/repo/packages/backend/src/${path}`
const command = file('modules/study/application/StartSessionCommand.ts')

tester.run('conventions/no-swallowed-errors', noSwallowedErrorsRule, {
  valid: [
    {
      filename: command,
      code: "const value = load.pipe(Effect.catchTag('SessionNotFound', () => Effect.void))",
    },
    {
      filename: command,
      code: "const value = load.pipe(Effect.catchCause(cause => Effect.logWarning('failed', cause)))",
    },
    {
      filename: command,
      code: 'const value = load.pipe(Effect.catch(error => Effect.fail(new LoadFailed({ error }))))',
    },
    {
      filename: command,
      code: 'const value = load.pipe(Effect.catch(() => { report(); return Effect.void }))',
    },
    {
      filename: file('modules/preparation/application/Load.ts'),
      code: 'const value = load.pipe(Effect.ignore)',
    },
    {
      filename: file('modules/study/application/StartSessionCommand.test.ts'),
      code: 'const value = load.pipe(Effect.ignore)',
    },
  ],
  invalid: [
    { filename: command, code: 'const value = load.pipe(Effect.ignore)', errors: [error] },
    {
      filename: file('runtime/jobs/JobQueue.ts'),
      code: 'const value = load.pipe(Effect.orElseSucceed(() => 0))',
      errors: [error],
    },
    {
      filename: command,
      code: 'const value = load.pipe(Effect.catch(() => Effect.void))',
      errors: [error],
    },
    {
      filename: command,
      code: 'const value = Effect.catchCause(load, () => Effect.succeed(0))',
      errors: [error],
    },
    {
      filename: command,
      code: 'const value = load.pipe(Effect.catch(() => { return Effect.succeedNone }))',
      errors: [error],
    },
    {
      filename: file('database/Transaction.ts'),
      code: 'const value = load.pipe(Effect.catch(Effect.succeed))',
      errors: [error],
    },
  ],
})
