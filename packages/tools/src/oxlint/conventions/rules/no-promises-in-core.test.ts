import { RuleTester } from 'oxlint/plugins-dev'

import { noPromisesInCoreRule } from './no-promises-in-core.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'promise' }
const file = (path: string) => `/repo/packages/backend/src/modules/study/${path}`
const asyncArrow = 'const load = async () => 1'

tester.run('conventions/no-promises-in-core', noPromisesInCoreRule, {
  valid: [
    { filename: file('infrastructure/HttpContentClient.ts'), code: asyncArrow },
    { filename: file('application/StartSessionCommand.test.ts'), code: asyncArrow },
    { filename: '/repo/packages/backend/src/runtime/email/Delivery.ts', code: asyncArrow },
    {
      filename: '/repo/packages/backend/src/modules/preparation/application/Load.ts',
      code: asyncArrow,
    },
    {
      filename: file('application/StartSessionCommand.ts'),
      code: 'const execute = Effect.gen(function* () { return yield* load })',
    },
    {
      filename: file('domain/SessionPolicy.ts'),
      code: 'type Loaded = Promise<number>; const value = new PromiseState()',
    },
  ],
  invalid: [
    { filename: file('domain/SessionPolicy.ts'), code: asyncArrow, errors: [error] },
    {
      filename: file('application/StartSessionCommand.ts'),
      code: 'async function load() { await read() }',
      errors: [error, error],
    },
    {
      filename: file('application/ports/SessionReader.ts'),
      code: 'const load = new Promise(resolve => resolve(1))',
      errors: [error],
    },
    {
      filename: file('domain/SessionRules.ts'),
      code: 'async function load() { for await (const value of values) { use(value) } }',
      errors: [error, error],
    },
  ],
})
