import { RuleTester } from 'oxlint/plugins-dev'

import { serviceVariableNamesRule } from './service-variable-names.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'name' }
const command = '/repo/apps/api/src/modules/preparation/application/archive-path.command.ts'

tester.run('conventions/service-variable-names', serviceVariableNamesRule, {
  valid: [
    {
      filename: command,
      code: 'function* run() { const preparationReader = yield* PreparationReader }',
    },
    {
      filename: command,
      code: 'function* run() { const examCalendarRepository = yield* ExamCalendarRepository }',
    },
    {
      filename: command,
      code: 'function* run() { const materialReader = yield* oralMaterialReader }',
    },
    { filename: command, code: 'function* run() { const sql = yield* SqlClient.SqlClient }' },
    {
      filename: '/repo/apps/platform/src/lib/client.ts',
      code: 'function* run() { const reader = yield* PreparationReader }',
    },
  ],
  invalid: [
    {
      filename: command,
      code: 'function* run() { const reader = yield* PreparationReader }',
      errors: [error],
    },
    {
      filename: command,
      code: 'function* run() { const repo = yield* ExamCalendarRepository }',
      errors: [error],
    },
    {
      filename: command,
      code: 'function* run() { const mail = yield* EmailService }',
      errors: [error],
    },
  ],
})
