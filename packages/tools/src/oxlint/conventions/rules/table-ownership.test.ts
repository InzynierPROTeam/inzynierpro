import { RuleTester } from 'oxlint/plugins-dev'

import { legacyModules } from '../../architecture-policy.ts'
import { createTableOwnershipRule } from './table-ownership.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const [legacy = ''] = legacyModules

const rankingStatements = 'modules/gamification/infrastructure/persistence/RankingStatements.ts'

const roleWrites = 'modules/staff/infrastructure/persistence/StaffWriteStatements.ts'

const rule = createTableOwnershipRule(
  [{ reader: rankingStatements, owners: ['identity'], reason: 'Ranking rows show names.' }],
  [
    {
      writer: roleWrites,
      owner: 'identity',
      table: 'users',
      column: 'role',
      reason: 'The staff role is a column of the account.',
    },
  ],
)

const source = '/repo/packages/backend/src'

const statements = `${source}/modules/gamification/infrastructure/persistence/XpStatements.ts`
const ranking = `${source}/modules/gamification/infrastructure/persistence/RankingStatements.ts`
const users = "import { users } from '~backend/database/tables/identity.js'\n"
const write = { messageId: 'write' }

const roleWriter = `${source}/${roleWrites}`

const statement = (sql: string) => `${users}const change = sql\`${sql}\``

const changeRole = statement(
  'UPDATE ${users} SET ${Table.names(users.role)} = ${role} WHERE ${users.id} = ${id}',
)

const writing = (sql: string, messageId: string) => ({
  filename: ranking,
  code: `${users}const change = ${sql}`,
  errors: [{ messageId }],
})

const rawWrites = [
  'sql`UPDATE public.users SET role = ${role}`',
  'sql`UPDATE "users" SET role = ${role}`',
  'sql`DELETE FROM ONLY users`',
  'sql`INSERT INTO users (id) VALUES (${id})`',
  "sql`DELETE FROM ${sql('users')}`",
  'sql`DELETE FROM public.${users}`',
  "sql.unsafe('DELETE FROM users')",
  'sql.unsafe(`DELETE FROM users`)',
  "sql.literal(all ? `DELETE FROM users` : '')",
  'sql`INSERT /* x */ INTO users (id) VALUES (1)`',
  "sql`-- don't\nDELETE FROM users WHERE name = 'a'`",
].map(sql => writing(sql, 'named'))

const foreignWrites = [
  "sql`DELETE FROM ONLY ${users.as('u')}`",
  'sql`UPDATE ${users} SET name = ${name}`',
].map(sql => writing(sql, 'write'))

const truncations = ['sql`TRUNCATE users`', 'sql`TRUNCATE TABLE ${xp}, ${users}`'].map(sql =>
  writing(sql, 'truncate'),
)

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
    {
      filename: statements,
      code: "import { xp } from '~backend/database/tables/gamification.js'\nconst totals = xp.as('t'); const save = sql`INSERT INTO ${totals} AS t VALUES (1) ON CONFLICT (id) DO UPDATE SET note = 'update users' WHERE ${id} IN (SELECT 1 FROM ${xp} FOR UPDATE OF t)`",
    },
    { filename: roleWriter, code: changeRole },
    {
      filename: ranking,
      code: `${users}const all = sql\`SELECT * FROM ${'${users}'} FOR UPDATE\``,
    },
    {
      filename: ranking,
      code: `${users}import { xpEntries } from '~backend/database/tables/gamification.js'\nconst touch = sql\`UPDATE ${'${xpEntries}'} SET ${'${users.id}'} = 1\``,
    },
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
    ...rawWrites,
    ...foreignWrites,
    ...truncations,
    {
      filename: roleWriter,
      code: statement('UPDATE ${users} SET ${Table.names(users.name)} = ${name} WHERE ${id}'),
      errors: [write],
    },
    {
      filename: roleWriter,
      code: statement(
        'UPDATE ${users} SET ${Table.names(users.role)} = ${role}, name = ${name} WHERE ${id}',
      ),
      errors: [write],
    },
    {
      filename: roleWriter,
      code: statement('DELETE FROM ${users} WHERE ${users.id} = ${id}'),
      errors: [write],
    },
    {
      filename: roleWriter,
      code: "import { authSessions } from '~backend/database/tables/identity.js'",
      errors: [{ messageId: 'owner' }],
    },
    {
      filename: `${source}/modules/staff/infrastructure/persistence/OtherStatements.ts`,
      code: changeRole,
      errors: [{ messageId: 'owner' }],
    },
    {
      filename: ranking,
      code: `${users}const remove = sql\`DELETE FROM ${'${users}'}\``,
      errors: [write],
    },
    {
      filename: ranking,
      code: `${users}const change = sql\`update ${'${users}'} set name = 1\``,
      errors: [write],
    },
    {
      filename: ranking,
      code: `${users}const add = sql\`INSERT INTO ${'${users}'} (id) VALUES (1)\``,
      errors: [write],
    },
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
