import { RuleTester } from 'oxlint/plugins-dev'

import { lockingStatementsRule } from './locking-statements.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })

const file = (name: string) =>
  `/repo/packages/backend/src/modules/study/infrastructure/persistence/${name}`

const statement = (name: string, clause: string) =>
  `const statements = { ${name}: SqlSchema.void({ execute: id => sql\`SELECT 1 FROM sessions WHERE id = \${id} ${clause}\` }) }`

tester.run('conventions/locking-statements', lockingStatementsRule, {
  valid: [
    { filename: file('SessionStatements.ts'), code: statement('lockSession', 'FOR UPDATE') },
    { filename: file('SessionStatements.ts'), code: statement('lock', 'FOR KEY SHARE') },
    { filename: file('SessionStatements.ts'), code: statement('findSession', '') },
    {
      filename: file('SqlSessionRepository.ts'),
      code: 'const run = statements.lockSession(id)',
    },
    {
      filename: file('SqlSessionReader.ts'),
      code: 'const run = statements.findSession(id)',
    },
    {
      filename:
        '/repo/packages/backend/src/modules/material-updates/infrastructure/PathStatements.ts',
      code: statement('findPath', 'FOR UPDATE'),
    },
  ],
  invalid: [
    {
      filename: file('SessionStatements.ts'),
      code: statement('findSession', 'FOR UPDATE'),
      errors: [{ messageId: 'name' }],
    },
    {
      filename: file('SessionStatements.ts'),
      code: statement('lockedSessions', 'FOR NO KEY UPDATE'),
      errors: [{ messageId: 'name' }],
    },
    {
      filename: file('SessionStatements.ts'),
      code: 'const guard = sql`SELECT pg_advisory_xact_lock(1)`',
      errors: [{ messageId: 'name' }],
    },
    {
      filename: file('SqlSessionReader.ts'),
      code: 'const run = statements.lockSession(id)',
      errors: [{ messageId: 'reader' }],
    },
    {
      filename: file('SqlSessionReader.ts'),
      code: statement('lockSession', 'FOR SHARE'),
      errors: [{ messageId: 'reader' }],
    },
  ],
})
