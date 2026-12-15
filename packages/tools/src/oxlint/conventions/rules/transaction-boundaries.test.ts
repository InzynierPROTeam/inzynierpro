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
    { filename: file('service'), code: "import type {Transaction} from '~api/lib/transaction.js'" },
    { filename: file('query'), code: "import {failTransaction} from '~api/lib/transaction.js'" },
    { filename, code: "import {within} from './save.transaction.js'" },
    { filename: '/repo/apps/api/src/lib/transaction.ts', code: 'sql.withTransaction(effect)' },
    { filename, code: transaction },
    { filename: file('transaction'), code: transaction },
    { filename: file('job'), code: imported },
    { filename, code: command + '; export const edit = (save) => save()' },
  ],
  invalid: [
    {
      filename: '/repo/apps/api/src/modules/staff/infrastructure/staff.repository.postgres.ts',
      code: 'sql.withTransaction(statements.add(id))',
      errors: [{ messageId: 'rawTransaction' }],
    },
    { filename, code: 'sql.withTransaction(operation)', errors: [{ messageId: 'rawTransaction' }] },
    {
      filename: file('service'),
      code: "const run = db['withTransaction']",
      errors: [{ messageId: 'rawTransaction' }],
    },
    {
      filename: file('transaction'),
      code: 'const {withTransaction: run} = sql',
      errors: [{ messageId: 'rawTransaction' }],
    },
    {
      filename: file('policy'),
      code: "import {Transaction} from '~api/lib/transaction.ts'",
      errors: [{ messageId: 'transaction' }],
    },
    {
      filename: file('query'),
      code: "import {Transaction} from '~api/lib/transaction'",
      errors: [{ messageId: 'transaction' }],
    },
    {
      filename: file('service'),
      code: "export {Transaction as Tx} from '~api/lib/transaction.js'",
      errors: [{ messageId: 'transaction' }],
    },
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
