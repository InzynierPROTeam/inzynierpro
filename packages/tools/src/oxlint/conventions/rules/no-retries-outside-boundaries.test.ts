import { RuleTester } from 'oxlint/plugins-dev'

import { noRetriesOutsideBoundariesRule } from './no-retries-outside-boundaries.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'repeat' }
const file = (path: string) => `/repo/packages/backend/src/modules/study/${path}`
const command = file('application/StartSessionCommand.ts')
const retried = 'const value = load.pipe(Effect.retry({ times: 3 }))'

tester.run('conventions/no-retries-outside-boundaries', noRetriesOutsideBoundariesRule, {
  valid: [
    { filename: file('infrastructure/integrations/HttpContentClient.ts'), code: retried },
    { filename: file('layers.ts'), code: retried },
    { filename: file('application/StartSessionCommand.test.ts'), code: retried },
    { filename: '/repo/packages/backend/src/runtime/email/Delivery.ts', code: retried },
    {
      filename: '/repo/packages/backend/src/modules/material-updates/application/Load.ts',
      code: retried,
    },
    {
      filename: command,
      code: 'const value = start.pipe(Effect.repeat({ until: Option.isSome }))',
    },
    { filename: command, code: 'const value = Effect.repeat(start, { while: isStale })' },
    { filename: command, code: 'const value = repository.retry(session)' },
  ],
  invalid: [
    { filename: command, code: 'const value = Effect.eventually(start)', errors: [error] },
    { filename: command, code: retried, errors: [error] },
    { filename: file('http/SessionHandlers.ts'), code: retried, errors: [error] },
    { filename: file('jobs/SweepHandler.ts'), code: retried, errors: [error] },
    {
      filename: command,
      code: 'const value = load.pipe(Effect.repeat({ times: 2 }))',
      errors: [error],
    },
    {
      filename: command,
      code: 'const value = load.pipe(Effect.repeat(schedule))',
      errors: [error],
    },
    { filename: command, code: 'const value = Stream.retry(events, schedule)', errors: [error] },
    { filename: command, code: "import { retry } from 'effect/Effect'", errors: [error] },
  ],
})
