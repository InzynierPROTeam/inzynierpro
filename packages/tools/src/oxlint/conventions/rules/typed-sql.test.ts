import { RuleTester } from 'oxlint/plugins-dev'

import { typedSqlRule } from './typed-sql.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const infrastructure = '/repo/apps/api/src/modules/study/infrastructure'
const statements = `${infrastructure}/study.statements.postgres.ts`
const reader = `${infrastructure}/study.reader.postgres.ts`

tester.run('conventions/typed-sql', typedSqlRule, {
  valid: [
    { filename: statements, code: 'const query = sql`SELECT ${record.columns} FROM ${users}`' },
    { filename: statements, code: 'const query = sql`SELECT id FROM (SELECT 1 AS id) recent`' },
    {
      filename: statements,
      code: 'const query = sql`SELECT ${users.id} FROM ${users} FOR UPDATE`',
    },
    { filename: statements, code: 'const order = sql`created_at`' },
    { filename: reader, code: 'const rows = yield* statements.findByIds(ids)' },
    {
      filename: reader,
      code: 'const run = function* () { const sql = yield* SqlClient.SqlClient\n const statements = makeStudyStatements(sql) }',
    },
    {
      filename: statements,
      code: 'const run = function* () { const sql = yield* SqlClient.SqlClient\n return sql.literal(direction) }',
    },
    {
      filename: '/repo/apps/api/src/migrations/0001_identity.ts',
      code: 'const migrate = sql`UPDATE users SET name=email`',
    },
  ],
  invalid: [
    {
      filename: reader,
      code: 'const run = function* () { const sql = yield* SqlClient.SqlClient\n return sql.unsafe(query) }',
      errors: [{ messageId: 'composedOutside' }],
    },
    {
      filename: `${infrastructure}/study.repository.postgres.ts`,
      code: 'const run = function* () { const database = yield* SqlClient.SqlClient\n return database.and(conditions) }',
      errors: [{ messageId: 'composedOutside' }],
    },
    {
      filename: reader,
      code: 'const query = sql`SELECT 1`',
      errors: [{ messageId: 'outsideStatements' }],
    },
    {
      filename: statements,
      code: 'const query = sql`SELECT ${users.id} FROM users`',
      errors: [{ messageId: 'literalRelation' }],
    },
    {
      filename: statements,
      code: 'const column = Table.expression(Schema.Int)`(SELECT COUNT(*) FROM xp_events)`',
      errors: [{ messageId: 'literalRelation' }],
    },
    {
      filename: statements,
      code: 'const query = sql<{ id: string }>`SELECT 1 AS id`',
      errors: [{ messageId: 'uncheckedType' }],
    },
    {
      filename: statements,
      code: 'const run = function* () { yield* sql`SELECT 1`.pipe(Effect.asVoid) }',
      errors: [{ messageId: 'directExecution' }],
    },
    {
      filename: reader,
      code: 'const decode = Schema.decodeUnknownEffect(Rows)',
      errors: [{ messageId: 'manualDecoding' }],
    },
  ],
})
