import { RuleTester } from 'oxlint/plugins-dev'

import { paginatedQueriesRule } from './paginated-queries.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const infrastructure = '/repo/packages/backend/src/modules/study/infrastructure'
const statements = `${infrastructure}/StudyStatements.ts`
const reader = `${infrastructure}/StudyReaderPostgres.ts`

tester.run('conventions/paginated-queries', paginatedQueriesRule, {
  valid: [
    { filename: statements, code: 'const q = { paginateNotes: cursorQuery(sql, options) }' },
    { filename: statements, code: 'const q = { paginate: offsetQuery(sql, options) }' },
    { filename: reader, code: 'const page = mapCursorPage(found, toNote)' },
    {
      filename: '/repo/packages/backend/src/modules/study/testing/InMemoryStudy.ts',
      code: "import { makeCursorPage } from '~backend/runtime/database/CursorPagination.js'",
    },
    { filename: reader, code: 'const page = { ...found, data: yield* withOptions(found.data) }' },
    { filename: reader, code: 'const view = { ...note, data: other.data.map(toNote) }' },
    {
      filename: '/repo/packages/backend/src/runtime/database/OffsetPagination.ts',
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
      code: "import { makeCursorPage } from '~backend/runtime/database/CursorPagination.js'",
      errors: [{ messageId: 'internals' }],
    },
    {
      filename: reader,
      code: 'const page = { ...found, data: found.data.map(toNote) }',
      errors: [{ messageId: 'mapping' }],
    },
  ],
})
