import { RuleTester } from 'oxlint/plugins-dev'

import { scratchBackend } from './scratch-backend.ts'
import { transactionBoundariesRule } from './transaction-boundaries.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })

const file = (role: string) =>
  '/repo/packages/backend/src/modules/scratch-profiles/application/Save' + role + '.ts'

const filename = file('Command')
const command = "export const save = Effect.fn('Staff.save')(fn)"
const transaction = "import {Transaction as Tx} from '~backend/runtime/database/Transaction.js'"
const imported = "import {save} from './SaveCommand.js'"

const source = scratchBackend({
  'modules/sources/public.ts':
    "export { execute as importSource } from './application/ImportSourceCommand.js'\nexport { SourceAccess } from './application/SourceAccess.js'\nexport { SourceCommand } from './domain/SourceCommand.js'\n",
  'modules/catalogue/public.ts':
    "import { execute } from './application/PublishCommand.js'\nimport * as RetireCommand from './application/RetireCommand.js'\nimport { CatalogueAccess } from './application/CatalogueAccess.js'\n\nexport { execute as publish, RetireCommand, CatalogueAccess }\n",
})

const workSource = (name: string) => source('modules/work/application/' + name + '.ts')
const sources = "from '~backend/modules/sources/public.js'"
const catalogue = "from '~backend/modules/catalogue/public.js'"
const commandError = { messageId: 'command' }

tester.run('conventions/transaction-boundaries', transactionBoundariesRule, {
  valid: [
    { filename: workSource('OpenWorkCommand'), code: `import { SourceAccess } ${sources}` },
    { filename: workSource('OpenWorkCommand'), code: `import type { importSource } ${sources}` },
    {
      filename: source('modules/work/jobs/OpenWorkHandler.ts'),
      code: `import { importSource } ${sources}`,
    },
    {
      filename: source('modules/work/domain/StudySessionDecider.ts'),
      code: "import type { SessionCommand } from './SessionCommand.js'",
    },
    {
      filename: source('modules/work/application/ports/SessionRepository.ts'),
      code: "import type { SessionCommand } from '../../domain/SessionCommand.js'",
    },
    {
      filename: workSource('FinishSessionCommand'),
      code: "import { SessionCommand } from '../domain/SessionCommand.js'",
    },
    { filename: workSource('OpenWorkCommand'), code: `import { SourceCommand } ${sources}` },
    { filename: workSource('OpenWorkCommand'), code: `import { CatalogueAccess } ${catalogue}` },
    {
      filename: file('Service'),
      code: "import type {Transaction} from '~backend/runtime/database/Transaction.js'",
    },
    {
      filename: file('Query'),
      code: "import {transactionName} from '~backend/runtime/database/Transaction.js'",
    },
    {
      filename: source('modules/work/mcp/WorkToolkit.ts'),
      code: "import { Transaction } from '~backend/runtime/database/Transaction.js'",
    },
    {
      filename: '/repo/packages/backend/src/runtime/database/Transaction.ts',
      code: 'sql.withTransaction(effect)',
    },
    { filename, code: transaction },
    { filename: '/repo/packages/backend/src/seed/accounts.ts', code: transaction },
    { filename, code: command + '; export const edit = (save) => save()' },
  ],
  invalid: [
    {
      filename: workSource('OpenWorkCommand'),
      code: `import { importSource } ${sources}`,
      errors: [commandError],
    },
    {
      filename: workSource('OpenWorkCommand'),
      code: `import { publish } ${catalogue}`,
      errors: [commandError],
    },
    {
      filename: workSource('OpenWorkCommand'),
      code: `import { RetireCommand } ${catalogue}`,
      errors: [commandError],
    },
    {
      filename: workSource('OpenWorkCommand'),
      code: `import * as Sources ${sources}`,
      errors: [commandError],
    },
    {
      filename: workSource('WorkIntake'),
      code: `import { importSource as load } ${sources}`,
      errors: [commandError],
    },
    {
      filename: workSource('WorkIntake'),
      code: "import * as CloseWorkCommand from './CloseWorkCommand.js'",
      errors: [commandError],
    },
    {
      filename:
        '/repo/packages/backend/src/modules/scratch-profiles/infrastructure/SqlStaffRepository.ts',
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
      code: "import {Transaction} from '~backend/runtime/database/Transaction.ts'",
      errors: [{ messageId: 'transaction' }],
    },
    {
      filename: file('Query'),
      code: "import {Transaction} from '~backend/runtime/database/Transaction'",
      errors: [{ messageId: 'transaction' }],
    },
    {
      filename: file('Service'),
      code: "export {Transaction as Tx} from '~backend/runtime/database/Transaction.js'",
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
      code: "import * as Tx from '~backend/runtime/database/Transaction.js'",
      errors: [{ messageId: 'transaction' }],
    },
  ],
})
