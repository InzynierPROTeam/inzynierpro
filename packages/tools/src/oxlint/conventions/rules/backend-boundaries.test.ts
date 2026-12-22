import { RuleTester } from 'oxlint/plugins-dev'

import { backendBoundariesRule } from './backend-boundaries.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const file = (name: string) => `/repo/packages/backend/src/${name}`
const sql = 'const rows = sql`SELECT id FROM users`'

tester.run('conventions/backend-boundaries', backendBoundariesRule, {
  valid: [
    {
      filename: file('modules/study/infrastructure/HttpAccessService.ts'),
      code: 'export const layer = Layer.empty',
    },
    { filename: file('modules/study/infrastructure/notes/SqlNoteReader.ts'), code: sql },
    {
      filename: file('modules/study/infrastructure/editor/HttpContentClient.ts'),
      code: "import { HttpClient } from 'effect/http'",
    },
    {
      filename: file('modules/study/http/materials/CatalogueHandlers.ts'),
      code: "import { HttpApiBuilder } from 'effect/http-api'; const group = HttpApiBuilder.group(Api, 'Catalogue', handlers)",
    },

    {
      filename: file('modules/study/infrastructure/SqlStudyReader.ts'),
      code: `import { SqlClient } from 'effect/sql'; ${sql}`,
    },
    { filename: file('modules/study/infrastructure/SqlStudyRepository.ts'), code: sql },
    { filename: file('modules/study/infrastructure/StudyStatements.ts'), code: sql },
    {
      filename: file('database/Transaction.ts'),
      code: "import { SqlClient } from 'effect/sql'",
    },
    {
      filename: file('runtime/jobs/JobQueue.ts'),
      code: "import { SqlClient } from 'effect/sql'",
    },
    { filename: file('database/migrations/0001_identity.ts'), code: sql },
    { filename: file('seed/Catalogue.ts'), code: sql },
    {
      filename: file('testing/legacy/sql/DatabaseCatalogue.ts'),
      code: `import { SqlClient } from 'effect/sql'; ${sql}`,
    },
    {
      filename: file('modules/study/http/Handlers.ts'),
      code: 'const value = "SELECT id FROM users"',
    },
    {
      filename: file('modules/study/application/PreviewQuery.ts'),
      code: 'const studyReader = yield* StudyReader',
    },
    {
      filename: file('modules/study/http/http.test.ts'),
      code: 'const result = yield* studyRepository.record(input)',
    },
    {
      filename: file('modules/study/application/Errors.ts'),
      code: "import type { SqlError } from 'effect/sql'",
    },
    {
      filename: file('modules/study/http/CatalogueHandlers.ts'),
      code: "import { HttpApiBuilder } from 'effect/http-api'; const group = HttpApiBuilder.group(Api, 'Catalogue', handlers)",
    },
    { filename: '/repo/packages/db/src/client.ts', code: "import { SqlClient } from 'effect/sql'" },
  ],
  invalid: [
    {
      filename: file('modules/study/infrastructure/SqlTransactionService.ts'),
      code: sql,
      errors: [{ messageId: 'sql' }],
    },
    { filename: file('database/Transaction.ts'), code: sql, errors: [{ messageId: 'sql' }] },
    {
      filename: file('database/Table.ts'),
      code: "import { SqlClient } from 'effect/sql'",
      errors: [{ messageId: 'sql' }],
    },
    {
      filename: file('database/nested/Transaction.ts'),
      code: "import { SqlClient } from 'effect/sql'",
      errors: [{ messageId: 'sql' }],
    },
    {
      filename: file('modules/study/infrastructure/editor/HttpContentClient.ts'),
      code: sql,
      errors: [{ messageId: 'sql' }],
    },
    {
      filename: file('modules/study/application/notes/SaveCommand.ts'),
      code: sql,
      errors: [{ messageId: 'sql' }],
    },

    {
      filename: file('modules/study/http/http.ts'),
      code: "import { HttpApiBuilder } from 'effect/http-api'; const group = HttpApiBuilder.group(Api, 'Study', handlers)",
      errors: [{ messageId: 'filename' }],
    },
    {
      filename: file('modules/study/http.ts'),
      code: "import { HttpApiBuilder } from 'effect/http-api'; const group = HttpApiBuilder.group(Api, 'Study', handlers)",
      errors: [{ messageId: 'filename' }],
    },
    {
      filename: file('modules/study/http/transport.ts'),
      code: "import { HttpApiBuilder as Http } from 'effect/http-api'; const group = Http.group(Api, 'Study', handlers)",
      errors: [{ messageId: 'filename' }],
    },
    { filename: '/repo/apps/api/src/server.ts', code: sql, errors: [{ messageId: 'sql' }] },
    { filename: '/repo/apps/worker/src/worker.ts', code: sql, errors: [{ messageId: 'sql' }] },
    {
      filename: file('modules/study/application/DocumentsQuery.ts'),
      code: sql,
      errors: [{ messageId: 'sql' }],
    },
    { filename: file('testing/legacy/Fixtures.ts'), code: sql, errors: [{ messageId: 'sql' }] },
    {
      filename: file('testing/legacy/sql/Fixtures.ts'),
      code: `import { SqlClient } from 'effect/sql'; ${sql}`,
      errors: [{ messageId: 'testSql' }, { messageId: 'testSql' }],
    },
    {
      filename: file('testing/legacy/sql/nested/DatabaseCatalogue.ts'),
      code: sql,
      errors: [{ messageId: 'sql' }],
    },
    {
      filename: file('modules/study/http/http.test.ts'),
      code: "import { SqlClient as Database } from 'effect/sql'",
      errors: [{ messageId: 'sql' }],
    },
    {
      filename: file('modules/study/http/Handlers.ts'),
      code: "import * as SQL from 'effect/sql'",
      errors: [{ messageId: 'sql' }],
    },
    {
      filename: file('modules/study/application/AccessPolicy.ts'),
      code: "import * as SqlClient from 'effect/sql/SqlClient'",
      errors: [{ messageId: 'sql' }],
    },
  ],
})
