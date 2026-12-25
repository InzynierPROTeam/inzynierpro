import { RuleTester } from 'oxlint/plugins-dev'

import { noRuntimeOutsideBoundariesRule } from './no-runtime-outside-boundaries.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'runtime' }
const file = (path: string) => `/repo/packages/backend/src/${path}`
const run = 'const value = Effect.runSync(program)'

tester.run('conventions/no-runtime-outside-boundaries', noRuntimeOutsideBoundariesRule, {
  valid: [
    { filename: '/repo/apps/api/src/main.ts', code: run },
    { filename: file('seed/main.ts'), code: run },
    { filename: file('runtime/http/HttpApplication.ts'), code: run },
    { filename: file('testing/SharedApi.ts'), code: run },
    { filename: file('modules/study/testing/Fixtures.ts'), code: run },
    { filename: file('modules/study/application/StartSessionCommand.test.ts'), code: run },
    { filename: file('modules/material-updates/infrastructure/FileClient.ts'), code: run },
    { filename: file('modules/study/application/RunQuery.ts'), code: 'const value = job.run(1)' },
    { filename: '/repo/apps/platform/src/lib/api.ts', code: run },
    { filename: '/repo/packages/auth/src/index.ts', code: run },
  ],
  invalid: [
    { filename: '/repo/packages/auth/src/user-name.ts', code: run, errors: [error] },
    {
      filename: file('modules/study/infrastructure/FileContentClient.ts'),
      code: run,
      errors: [error],
    },
    {
      filename: file('layers.ts'),
      code: 'const value = Effect.runPromiseExit(program)',
      errors: [error],
    },
    {
      filename: file('database/Transaction.ts'),
      code: 'const value = Effect.runFork(program)',
      errors: [error],
    },
    {
      filename: '/repo/apps/worker/src/worker.ts',
      code: "import { ManagedRuntime } from 'effect'",
      errors: [error],
    },
    {
      filename: file('modules/study/http/Handlers.ts'),
      code: "import * as ManagedRuntime from 'effect/ManagedRuntime'",
      errors: [error],
    },
    {
      filename: file('modules/study/application/StartSessionCommand.ts'),
      code: "import { runPromise } from 'effect/Effect'",
      errors: [error],
    },
  ],
})
