import { RuleTester } from 'oxlint/plugins-dev'

import { noUuidV4Rule } from './no-uuid-v4.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })

tester.run('conventions/no-uuid-v4', noUuidV4Rule, {
  valid: [
    'const id = yield* secureRandom.uuidV7()',
    'const id = SecureRandom.uuidV7Unsafe()',
    'const table = sql`CREATE TABLE goals (id uuid PRIMARY KEY DEFAULT uuidv7())`',
    "const id = '50000000-0000-7000-8000-000000000001'",
  ],
  invalid: [
    { code: 'const id = crypto.randomUUID()', errors: [{ messageId: 'generator' }] },
    { code: "import { randomUUID } from 'node:crypto'", errors: [{ messageId: 'generator' }] },
    { code: 'const id = yield* secureRandom.uuidV4()', errors: [{ messageId: 'generator' }] },
    { code: 'const id = SecureRandom.uuidV4Unsafe()', errors: [{ messageId: 'generator' }] },
    {
      code: 'const table = sql`CREATE TABLE goals (id uuid DEFAULT gen_random_uuid())`',
      errors: [{ messageId: 'sql' }],
    },
    { code: 'const rows = sql`SELECT uuidv4() AS id`', errors: [{ messageId: 'sql' }] },
    {
      code: "const id = '50000000-0000-4000-8000-000000000001'",
      errors: [{ messageId: 'literal' }],
    },
    {
      code: 'const id = `${prefix}000000-0000-4000-8000-${index}`',
      errors: [{ messageId: 'literal' }],
    },
  ],
})
