import { RuleTester } from 'oxlint/plugins-dev'

import { legacyModules } from '../../architecture-policy.ts'
import { createTableOwnershipRule } from './table-ownership.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const [legacy = ''] = legacyModules

const rankingStatements = 'modules/gamification/infrastructure/persistence/RankingStatements.ts'

const rule = createTableOwnershipRule([
  { reader: rankingStatements, owners: ['identity'], reason: 'Ranking rows show names.' },
])

const source = '/repo/packages/backend/src'

const statements = `${source}/modules/gamification/infrastructure/persistence/XpStatements.ts`

const from = (filename: string, table: string) => ({
  filename,
  code: `import { rows } from '~backend/database/tables/${table}.js'`,
})

const failing = (filename: string, table: string) => ({
  ...from(filename, table),
  errors: [{ messageId: 'owner' }],
})

tester.run('conventions/table-ownership', rule, {
  valid: [
    from(statements, 'gamification'),
    from(
      `${source}/modules/gamification/infrastructure/persistence/RankingStatements.ts`,
      'identity',
    ),
    from(
      `${source}/workflows/material-updates/infrastructure/persistence/A.ts`,
      'material-updates',
    ),
    from(`${source}/runtime/storage/StoredFiles.ts`, 'storage'),
    from(`${source}/modules/gamification/testing/XpFixtures.ts`, 'identity'),
    from(
      `${source}/modules/gamification/infrastructure/persistence/A.integration.test.ts`,
      'identity',
    ),
    from(`${source}/testing/Database.ts`, 'identity'),
    from(`${source}/seed/Catalogue.ts`, 'identity'),
    from(`${source}/modules/${legacy}/infrastructure/a.reader.postgres.ts`, 'identity'),
  ],
  invalid: [
    failing(statements, 'identity'),
    failing(
      `${source}/modules/gamification/infrastructure/persistence/RankingStatements.ts`,
      'sources',
    ),
    failing(`${source}/runtime/storage/StoredFiles.ts`, 'sources'),
    failing(`${source}/workflows/path-reset/infrastructure/persistence/A.ts`, 'mock-exams'),
    {
      filename: statements,
      code: "export { users } from '../../../../database/tables/identity.js'",
      errors: [{ messageId: 'owner' }],
    },
  ],
})
