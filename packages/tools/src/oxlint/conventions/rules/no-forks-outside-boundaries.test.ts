import { RuleTester } from 'oxlint/plugins-dev'

import { noForksOutsideBoundariesRule } from './no-forks-outside-boundaries.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'fork' }
const file = (path: string) => `/repo/packages/backend/src/${path}`
const forked = 'const fiber = Effect.forkScoped(work)'

tester.run('conventions/no-forks-outside-boundaries', noForksOutsideBoundariesRule, {
  valid: [
    { filename: file('runtime/jobs/JobQueue.ts'), code: forked },
    { filename: file('modules/study/jobs/RecoveryHandler.ts'), code: forked },
    { filename: file('layers.ts'), code: forked },
    { filename: file('modules/study/application/StartSessionCommand.test.ts'), code: forked },
    { filename: file('modules/material-updates/application/Load.ts'), code: forked },
    {
      filename: file('modules/study/application/StartSessionCommand.ts'),
      code: 'const copy = repository.fork(session)',
    },
  ],
  invalid: [
    {
      filename: file('modules/study/application/StartSessionCommand.ts'),
      code: forked,
      errors: [error],
    },
    {
      filename: file('modules/study/layers.ts'),
      code: 'const fiber = work.pipe(Effect.forkDetach)',
      errors: [error],
    },
    {
      filename: file('database/Transaction.ts'),
      code: 'const fiber = Effect.forkChild(work)',
      errors: [error],
    },
    {
      filename: file('modules/study/application/StartSessionCommand.ts'),
      code: "import { forkScoped } from 'effect/Effect'; const fiber = forkScoped(work)",
      errors: [error],
    },
    {
      filename: file('modules/study/application/StartSessionCommand.ts'),
      code: "import { FiberSet } from 'effect'",
      errors: [error],
    },
    {
      filename: file('modules/study/application/StartSessionCommand.ts'),
      code: "import { make } from 'effect/FiberMap'",
      errors: [error],
    },
    {
      filename: file('modules/study/application/StartSessionCommand.ts'),
      code: "import * as FiberHandle from 'effect/FiberHandle'",
      errors: [error],
    },
  ],
})
