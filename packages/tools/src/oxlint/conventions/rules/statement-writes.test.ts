import { RuleTester } from 'oxlint/plugins-dev'

import { statementWritesRule } from './statement-writes.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const filename = '/repo/packages/backend/src/modules/work/infrastructure/WorkStatements.ts'

const statement = (name: string, query: string) =>
  `const make = sql => ({ ${name}: SqlSchema.void({ execute: () => sql\`${query}\` }) })`

tester.run('conventions/statement-writes', statementWritesRule, {
  valid: [
    {
      filename: '/repo/packages/backend/src/runtime/storage/StoredFilesStatements.ts',
      code: statement('claim', 'UPDATE ${pendingFiles} SET state = ${state}'),
    },
    {
      filename,
      code: statement('merge', "UPDATE ${items} SET status = ${status} WHERE kind = 'task'"),
    },
    {
      filename,
      code: statement(
        'add',
        "INSERT INTO ${reports} VALUES (${id}) ON CONFLICT (${id}) WHERE status IN ('open') DO NOTHING",
      ),
    },
    { filename, code: statement('find', "SELECT 'task' FROM ${items} FOR UPDATE") },
    { filename, code: statement('addEvent', 'INSERT INTO ${workEvents} VALUES (${id})') },
    {
      filename,
      code: `
        import { cosmeticChange } from '@inzpro/domain/modules/work/work'
        ${statement('publish', 'UPDATE ${items} SET base = CASE WHEN ${kind} = ${cosmeticChange} THEN ${a} END')}
      `,
    },
  ],
  invalid: [
    {
      filename: '/repo/packages/backend/src/runtime/storage/StoredFilesStatements.ts',
      code: statement('claim', "UPDATE ${pendingFiles} SET state = 'claimed'"),
      errors: [{ messageId: 'literal' }],
    },
    {
      filename,
      code: statement('merge', "UPDATE ${items} SET status = 'merged' WHERE id = ${id}"),
      errors: [{ messageId: 'literal' }],
    },
    {
      filename,
      code: statement('add', "INSERT INTO ${items} (kind) VALUES ('task')"),
      errors: [{ messageId: 'literal' }],
    },
    {
      filename,
      code: statement('copy', "INSERT INTO ${items} SELECT ${id}, 'task' FROM ${items}"),
      errors: [{ messageId: 'literal' }],
    },
    {
      filename,
      code: `
        import { mergedStatus } from '@inzpro/domain/modules/work/work'
        ${statement('merge', 'UPDATE ${items} SET status = ${status}, previous = COALESCE(${a}, ${mergedStatus})')}
      `,
      errors: [{ messageId: 'constant' }],
    },
    {
      filename,
      code: statement('attach', 'INSERT INTO ${workEvents} VALUES (${id})'),
      errors: [{ messageId: 'history' }],
    },
  ],
})
