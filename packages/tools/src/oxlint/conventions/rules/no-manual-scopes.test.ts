import { RuleTester } from 'oxlint/plugins-dev'

import { noManualScopesRule } from './no-manual-scopes.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'scope' }
const file = (path: string) => `/repo/packages/backend/src/modules/study/${path}`
const command = file('application/StartSessionCommand.ts')
const opened = 'const scope = Scope.make()'

tester.run('conventions/no-manual-scopes', noManualScopesRule, {
  valid: [
    { filename: command, code: 'const value = load.pipe(Effect.scoped)' },
    { filename: command, code: 'const resource = Effect.acquireRelease(open, close)' },
    { filename: file('testing/Sessions.ts'), code: opened },
    { filename: '/repo/packages/backend/src/runtime/worker/Supervision.ts', code: opened },
    {
      filename: '/repo/packages/backend/src/modules/material-updates/application/Load.ts',
      code: opened,
    },
  ],
  invalid: [
    { filename: command, code: opened, errors: [error] },
    { filename: file('layers.ts'), code: 'const context = Layer.build(layer)', errors: [error] },
    {
      filename: file('infrastructure/integrations/HttpContentClient.ts'),
      code: 'const done = Scope.close(scope, exit)',
      errors: [error],
    },
    { filename: command, code: "import { fork } from 'effect/Scope'", errors: [error] },
  ],
})
