import { RuleTester } from 'oxlint/plugins-dev'

import { flatSqlSelectsRule } from './flat-sql-selects.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'nested' }
const adapter = '/repo/packages/backend/src/modules/study/infrastructure/SqlStudyReader.ts'

tester.run('conventions/flat-sql-selects', flatSqlSelectsRule, {
  valid: [
    {
      filename: '/repo/packages/backend/src/runtime/jobs/JobBacklogStatements.ts',
      code: 'const rows = sql`SELECT queue_name FROM ${jobs}`',
    },
    {
      filename: adapter,
      code: 'const rows = sql`SELECT s.id, s.title FROM sessions s WHERE s.id=${id} LIMIT 1`',
    },
    {
      filename: adapter,
      code: 'const rows = sql`SELECT count(*)::integer AS count FROM sessions`',
    },
    {
      filename: '/repo/packages/backend/src/database/migrations/0005_written_content.ts',
      code: 'const migrate = sql`UPDATE revisions SET body=to_jsonb(body_text)`',
    },
    {
      filename: adapter,
      code: 'const column = Table.expression(Schema.String)`lower(${users.email})`',
    },
  ],
  invalid: [
    {
      filename: '/repo/packages/backend/src/runtime/storage/StoredFilesStatements.ts',
      code: 'const rows = sql`SELECT json_agg(id) FROM ${storedFiles}`',
      errors: [error],
    },
    {
      filename: adapter,
      code: 'const column = Table.expression(Schema.Unknown)`to_jsonb(${users.email})`',
      errors: [error],
    },
    {
      filename: adapter,
      code: "const rows = sql`SELECT json_build_object('id', s.id) FROM sessions s`",
      errors: [error],
    },
    {
      filename: adapter,
      code: 'const rows = sql`SELECT s.id, JSONB_AGG(o.id) FROM sessions s JOIN options o ON o.session_id=s.id GROUP BY s.id`',
      errors: [error],
    },
    {
      filename: adapter,
      code: 'const rows = sql`SELECT array_agg(o.id ORDER BY o.position) AS ids FROM options o WHERE o.question_id=${id}`',
      errors: [error],
    },
  ],
})
