import { RuleTester } from 'oxlint/plugins-dev'

import { transactionBoundariesRule } from './transaction-boundaries.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })

const file = (role: string) =>
  '/repo/packages/backend/src/modules/staff/application/Save' + role + '.ts'

const filename = file('Command')
const command = "export const save = Effect.fn('Staff.save')(fn)"
const transaction = "import {Transaction as Tx} from '~backend/database/Transaction.js'"
const imported = "import {save} from './SaveCommand.js'"

tester.run('conventions/transaction-boundaries', transactionBoundariesRule, {
  valid: [
    {
      filename: file('Service'),
      code: "import type {Transaction} from '~backend/database/Transaction.js'",
    },
    {
      filename: file('Query'),
      code: "import {transactionName} from '~backend/database/Transaction.js'",
    },
    {
      filename: '/repo/packages/backend/src/database/Transaction.ts',
      code: 'sql.withTransaction(effect)',
    },
    { filename, code: transaction },
    { filename: '/repo/packages/backend/src/seed/accounts.ts', code: transaction },
    { filename: file('Job'), code: imported },
    { filename, code: command + '; export const edit = (save) => save()' },
  ],
  invalid: [
    {
      filename: '/repo/packages/backend/src/modules/staff/infrastructure/SqlStaffRepository.ts',
      code: 'sql.withTransaction(statements.add(id))',
      errors: [{ messageId: 'rawTransaction' }],
    },
    { filename, code: 'sql.withTransaction(operation)', errors: [{ messageId: 'rawTransaction' }] },
    {
      filename: file('Service'),
      code: "const run = db['withTransaction']",
      errors: [{ messageId: 'rawTransaction' }],
    },
    {
      filename: '/repo/packages/backend/src/seed/accounts.ts',
      code: 'const {withTransaction: run} = sql',
      errors: [{ messageId: 'rawTransaction' }],
    },
    {
      filename: file('Policy'),
      code: "import {Transaction} from '~backend/database/Transaction.ts'",
      errors: [{ messageId: 'transaction' }],
    },
    {
      filename: file('Query'),
      code: "import {Transaction} from '~backend/database/Transaction'",
      errors: [{ messageId: 'transaction' }],
    },
    {
      filename: file('Service'),
      code: "export {Transaction as Tx} from '~backend/database/Transaction.js'",
      errors: [{ messageId: 'transaction' }],
    },
    {
      filename,
      code: command + "; export const edit = Effect.fn('Staff.edit')(() => save())",
      errors: [{ messageId: 'command' }],
    },
    { filename, code: imported, errors: [{ messageId: 'command' }] },
    { filename: file('Service'), code: transaction, errors: [{ messageId: 'transaction' }] },
    {
      filename: file('Service'),
      code: "import * as Tx from '~backend/database/Transaction.js'",
      errors: [{ messageId: 'transaction' }],
    },
  ],
})
