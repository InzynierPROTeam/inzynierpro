import { RuleTester } from 'oxlint/plugins-dev'

import { sqlTextRule } from './sql-text.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const file = '/repo/packages/backend/src/modules/study/infrastructure/SessionStatements.ts'

tester.run('conventions/sql-text', sqlTextRule, {
  valid: [
    { filename: file, code: 'const query = sql`SELECT committed_at FROM sessions`' },
    { filename: file, code: "const order = sql.literal(isAscending ? 'ASC' : 'DESC')" },
    { filename: file, code: 'const clause = sql.unsafe(`NOW()`)' },
    {
      filename: '/repo/packages/backend/src/database/migrations/0001_sessions.ts',
      code: 'const run = sql`BEGIN`',
    },
  ],
  invalid: [
    { filename: file, code: 'const run = sql`BEGIN`', errors: [{ messageId: 'transaction' }] },
    {
      filename: file,
      code: 'const run = sql`SELECT 1; COMMIT`',
      errors: [{ messageId: 'transaction' }],
    },
    {
      filename: file,
      code: "const run = sql.unsafe('BEGIN')",
      errors: [{ messageId: 'transaction' }],
    },
    {
      filename: file,
      code: "const run = sql.literal(isDone ? 'COMMIT' : 'ROLLBACK')",
      errors: [{ messageId: 'transaction' }],
    },
    {
      filename: file,
      code: 'const order = sql.literal(direction)',
      errors: [{ messageId: 'raw' }],
    },
    {
      filename: file,
      code: 'const query = sql.unsafe(`SELECT * FROM ${table}`)',
      errors: [{ messageId: 'raw' }],
    },
  ],
})
