import { RuleTester } from 'oxlint/plugins-dev'

import { persistenceAdaptersRule } from './persistence-adapters.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const repository = '/repo/packages/backend/src/modules/work/infrastructure/SqlWorkRepository.ts'
const reader = '/repo/packages/backend/src/modules/work/infrastructure/SqlWorkReader.ts'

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
    { filename: reader, code: "import type { WorkSummary } from '../domain/WorkModel.js'" },
    { filename: reader, code: "import type { WorkRule } from '../domain/WorkRules.js'" },
  ],
  invalid: [
    {
      filename: reader,
      code: "import { workDeadline } from '../domain/WorkRules.js'",
      errors: [{ messageId: 'behaviour' }],
    },
    {
      filename: '/repo/packages/backend/src/modules/work/infrastructure/WorkStatements.ts',
      code: "import { WorkNotFound } from '~backend/modules/work/domain/Errors.js'",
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
      code: "import { studyDate } from '../domain/WorkRules.js'",
      errors: [{ messageId: 'behaviour' }],
    },
    {
      filename: repository,
      code: "import { UnknownWork } from '~backend/modules/work/domain/Errors.js'",
      errors: [{ messageId: 'behaviour' }],
    },
  ],
})
