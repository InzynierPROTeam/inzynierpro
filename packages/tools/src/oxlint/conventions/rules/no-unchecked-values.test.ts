import { RuleTester } from 'oxlint/plugins-dev'

import { noUncheckedValuesRule } from './no-unchecked-values.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'unchecked' }
const file = (path: string) => `/repo/packages/backend/src/${path}`
const command = file('modules/study/application/StartSessionCommand.ts')

tester.run('conventions/no-unchecked-values', noUncheckedValuesRule, {
  valid: [
    { filename: command, code: 'const session = Session.make(input, { disableChecks: false })' },
    { filename: command, code: 'const value = Option.getOrElse(session, () => empty)' },
    { filename: command, code: 'const value = !session' },
    { filename: command, code: 'if (session !== undefined) { use(session) }' },
    {
      filename: file('modules/material-updates/application/Load.ts'),
      code: 'const value = session!',
    },
    {
      filename: file('modules/study/application/StartSessionCommand.test.ts'),
      code: 'const value = Option.getOrThrow(session)',
    },
  ],
  invalid: [
    {
      filename: command,
      code: 'const session = Session.make(input, { disableChecks: true })',
      errors: [{ messageId: 'invalid' }],
    },
    { filename: command, code: 'const value = session!', errors: [error] },
    {
      filename: command,
      code: 'const value = Option.getOrThrow(session)',
      errors: [error],
    },
    {
      filename: file('runtime/http/Authentication.ts'),
      code: 'const value = session.pipe(Option.getOrThrowWith(toError))',
      errors: [error],
    },
    {
      filename: file('database/Table.ts'),
      code: 'const value = Result.getOrThrow(decoded)',
      errors: [error],
    },
  ],
})
