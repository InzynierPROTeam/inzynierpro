import { RuleTester } from 'oxlint/plugins-dev'

import { transactionBoundariesRule } from './transaction-boundaries.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const file = (role: string) => '/repo/apps/api/src/modules/staff/application/save.' + role + '.ts'
const filename = file('command')
const command = "export const save = Effect.fn('Staff.save')(fn)"
const transaction = "import {Transaction as Tx} from '~api/lib/transaction.js'"
const imported = "import {save} from './save.command.js'"

tester.run('conventions/transaction-boundaries', transactionBoundariesRule, {
  valid: [
    { filename, code: transaction },
    { filename: file('transaction'), code: transaction },
    { filename: file('job'), code: imported },
    { filename, code: command + '; export const edit = (save) => save()' },
  ],
  invalid: [
    {
      filename,
      code: command + "; export const edit = Effect.fn('Staff.edit')(() => save())",
      errors: [{ messageId: 'command' }],
    },
    { filename, code: imported, errors: [{ messageId: 'command' }] },
    { filename: file('transaction'), code: imported, errors: [{ messageId: 'command' }] },
    { filename: file('service'), code: transaction, errors: [{ messageId: 'transaction' }] },
    {
      filename: file('service'),
      code: "import * as Tx from '~api/lib/transaction.js'",
      errors: [{ messageId: 'transaction' }],
    },
    {
      filename: file('service'),
      code: "import {within} from './save.transaction.js'",
      errors: [{ messageId: 'transaction' }],
    },
  ],
})
