import { RuleTester } from 'oxlint/plugins-dev'

import { paginatedQueriesRule } from './paginated-queries.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const infrastructure = '/repo/apps/api/src/modules/study/infrastructure'
const statements = `${infrastructure}/study.statements.postgres.ts`
const reader = `${infrastructure}/study.reader.postgres.ts`

tester.run('conventions/paginated-queries', paginatedQueriesRule, {
  valid: [
    { filename: statements, code: 'const q = { paginateNotes: cursorQuery(sql, options) }' },
    { filename: statements, code: 'const q = { paginate: offsetQuery(sql, options) }' },
    { filename: reader, code: 'const page = mapCursorPage(found, toNote)' },
    { filename: reader, code: 'const page = { ...found, data: yield* withOptions(found.data) }' },
    { filename: reader, code: 'const view = { ...note, data: other.data.map(toNote) }' },
    {
      filename: '/repo/apps/api/src/lib/offset-pagination.ts',
      code: 'const q = sql`${matching} LIMIT ${limit} OFFSET ${offset}`',
    },
  ],
  invalid: [
    {
      filename: statements,
      code: 'const q = sql`SELECT 1 LIMIT ${limit} OFFSET ${offset}`',
      errors: [{ messageId: 'offset' }],
    },
    {
      filename: statements,
      code: 'const q = { paginateNotes: SqlSchema.findAll(options) }',
      errors: [{ messageId: 'helper' }],
    },
    {
      filename: statements,
      code: 'const q = { findNotes: cursorQuery(sql, options) }',
      errors: [{ messageId: 'name' }],
    },
    {
      filename: reader,
      code: "import { makeCursorPage } from '~api/lib/cursor-pagination.js'",
      errors: [{ messageId: 'internals' }],
    },
    {
      filename: reader,
      code: 'const page = { ...found, data: found.data.map(toNote) }',
      errors: [{ messageId: 'mapping' }],
    },
  ],
})
