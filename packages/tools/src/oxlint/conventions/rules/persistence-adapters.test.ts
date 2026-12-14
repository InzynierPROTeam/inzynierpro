import { RuleTester } from 'oxlint/plugins-dev'

import { persistenceAdaptersRule } from './persistence-adapters.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const repository = '/repo/apps/api/src/modules/work/infrastructure/work.repository.postgres.ts'
const reader = '/repo/apps/api/src/modules/work/infrastructure/work.reader.postgres.ts'

const inMethod = (body: string) => `
  const statements = makeWorkStatements(sql)
  WorkRepository.of({
    change: Effect.fn('WorkRepository.change')(function* (id) {
      ${body}
    }),
  })
`

tester.run('conventions/persistence-adapters', persistenceAdaptersRule, {
  valid: [
    {
      filename: repository,
      code: `
        import { openStatus } from '@inzpro/domain/modules/work/work'
        const isOpen = row => row.status === openStatus
      `,
    },
    {
      filename: repository,
      code: `
        import { reportType } from '@inzpro/domain/modules/work/work'
        const tables = { [reportType]: reports }
      `,
    },
    {
      filename: repository,
      code: `
        import type { openStatus } from '@inzpro/domain/modules/work/work'
        import { WorkId } from '@inzpro/domain/modules/work/work'
        const open: typeof openStatus = row.status
        const id = WorkId.make(row.id)
      `,
    },
    {
      filename: repository,
      code: inMethod('yield* statements.touchItem(id)\nyield* statements.addEvent(id)'),
    },
    {
      filename: repository,
      code: inMethod('yield* statements.copyTargets(id)\nyield* statements.markMerged(id)'),
    },
    { filename: reader, code: "import type { WorkSummary } from '../domain/work.model.js'" },
    { filename: reader, code: "import type { WorkRule } from '../domain/work.rules.js'" },
  ],
  invalid: [
    {
      filename: reader,
      code: "import { workDeadline } from '../domain/work.rules.js'",
      errors: [{ messageId: 'behaviour' }],
    },
    {
      filename: '/repo/apps/api/src/modules/work/infrastructure/work.statements.postgres.ts',
      code: "import { WorkNotFound } from '~api/modules/work/domain/errors.js'",
      errors: [{ messageId: 'behaviour' }],
    },
    {
      filename: repository,
      code: inMethod('yield* statements.addSource(id)\nyield* statements.addAttachedEvent(id)'),
      errors: [{ messageId: 'history' }],
    },
    {
      filename: repository,
      code: `
        import { openStatus } from '@inzpro/domain/modules/work/work'
        statements.add({ status: openStatus })
      `,
      errors: [{ messageId: 'value' }],
    },
    {
      filename: repository,
      code: "import { studyDate } from '../domain/work.rules.js'",
      errors: [{ messageId: 'behaviour' }],
    },
    {
      filename: repository,
      code: "import { UnknownWork } from '~api/modules/work/domain/errors.js'",
      errors: [{ messageId: 'behaviour' }],
    },
    {
      filename: repository,
      code: inMethod('yield* sql.withTransaction(statements.add(id))'),
      errors: [{ messageId: 'transaction' }],
    },
  ],
})
