import { RuleTester } from 'oxlint/plugins-dev'

import { typedSqlRule } from './typed-sql.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const infrastructure = '/repo/packages/backend/src/modules/study/infrastructure'
const statements = `${infrastructure}/StudyStatements.ts`
const reader = `${infrastructure}/SqlStudyReader.ts`

const byId = (table: string, tail = '', method = 'findOneOption') =>
  'SqlSchema.' +
  method +
  '({Request:Id,Result:row.Result,execute:id=>sql`SELECT ${row.columns} FROM ${' +
  table +
  '} WHERE ${' +
  table +
  '.id} = ${id} ' +
  tail +
  '`})'

const runtime = '/repo/packages/backend/src/runtime'

const inClient = (use: string) =>
  `function* read() { const sql = yield* SqlClient.SqlClient\n ${use} }`

tester.run('conventions/typed-sql', typedSqlRule, {
  valid: [
    { filename: `${runtime}/jobs/JobQueue.ts`, code: inClient('yield* sql.afterCommit(log)') },
    { filename: `${runtime}/storage/StoredFilesStatements.ts`, code: byId('pendingFiles') },
    { filename: `${runtime}/http/Health.ts`, code: inClient('sql`SELECT 1`') },
    { filename: statements, code: byId('contentUploads') },
    {
      filename: statements,
      code: byId('referenceDocuments', 'AND ${referenceDocuments.ownerId} = ${userId} LIMIT 1'),
    },
    { filename: statements, code: byId('documentEditions', 'FOR UPDATE') },
    {
      filename: statements,
      code: byId(
        'contentAssets',
        'AND ${contentAssets.mediaType} = ${pdfMediaType} AND ${contentAssets.ownerId} = ${userId}',
      ),
    },
    {
      filename: statements,
      code: 'SqlResolver.findById({execute:ids=>sql`SELECT ${row.columns} FROM ${contentAssets} WHERE ${contentAssets.id} IN ${sql.in(ids)}`})',
    },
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
      filename: '/repo/packages/backend/src/database/migrations/0001_identity.ts',
      code: 'const migrate = sql`UPDATE users SET name=email`',
    },
  ],
  invalid: [
    {
      filename: `${runtime}/storage/StoredFiles.ts`,
      code: 'const rows = sql`SELECT 1`',
      errors: [{ messageId: 'outsideStatements' }],
    },
    {
      filename: `${runtime}/jobs/JobQueue.ts`,
      code: inClient('const table = sql(name)'),
      errors: [{ messageId: 'composedOutside' }],
    },
    {
      filename: `${runtime}/jobs/JobBacklogStatements.ts`,
      code: 'const query = sql<{ id: string }>`SELECT 1 AS id`',
      errors: [{ messageId: 'uncheckedType' }],
    },
    {
      filename: statements,
      code: byId('contentAssets', 'AND ${contentAssets.mediaType} = ${pdfMediaType} LIMIT 1'),
      errors: [{ messageId: 'sharedById' }],
    },
    {
      filename: statements,
      code: byId(
        'contentAssets',
        'AND ${contentAssets.mediaType} IN ${sql.in(imageMediaTypes)} LIMIT 1',
      ),
      errors: [{ messageId: 'sharedById' }],
    },
    {
      filename: statements,
      code: byId('districtChambers', 'LIMIT 1', 'findOne'),
      errors: [{ messageId: 'sharedById' }],
    },
    {
      filename: statements,
      code:
        "import {documentEditions as editions} from '~backend/database/tables/learning-content.js';" +
        byId('editions'),
      errors: [{ messageId: 'sharedById' }],
    },
    {
      filename: reader,
      code: 'const run = function* () { const sql = yield* SqlClient.SqlClient\n return sql.unsafe(query) }',
      errors: [{ messageId: 'composedOutside' }],
    },
    {
      filename: `${infrastructure}/SqlStudyRepository.ts`,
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
