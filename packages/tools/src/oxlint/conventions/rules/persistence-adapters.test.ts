import { RuleTester } from 'oxlint/plugins-dev'

import { persistenceAdaptersRule } from './persistence-adapters.ts'
import { scratchBackend } from './scratch-backend.ts'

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

const source = scratchBackend({
  'modules/learning/public.ts':
    "export { studyDayOf } from './domain/StudyDayPolicy.js'\nexport { StatisticCount } from './domain/LearningStatisticsModel.js'\n",
})

const publicReader = source('modules/work/infrastructure/persistence/SqlWorkReader.ts')
const learning = "from '~backend/modules/learning/public.js'"
const stored = '/repo/packages/backend/src/runtime/storage/StoredFiles.ts'
const persisting = "import { storedFilesStatements } from './StoredFilesStatements.js'\n"
const behaviour = { messageId: 'behaviour' }

tester.run('conventions/persistence-adapters', persistenceAdaptersRule, {
  valid: [
    { filename: publicReader, code: `import { StatisticCount } ${learning}` },
    { filename: repository, code: "import type { WorkPolicy } from '../domain/WorkPolicy.js'" },
    { filename: repository, code: "import { type Event } from '../domain/WorkDecider.js'" },
    { filename: stored, code: persisting + "import { ContentAsset } from './StoredFileModel.js'" },
    {
      filename: '/repo/packages/backend/src/runtime/storage/FileUploads.ts',
      code: "import { uploadUrlLifetime } from './UploadRules.js'",
    },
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
      filename: repository,
      code: "import * as WorkPolicy from '../domain/WorkPolicy.js'",
      errors: [behaviour],
    },
    {
      filename: reader,
      code: "import * as WorkDecider from '../domain/WorkDecider.js'",
      errors: [behaviour],
    },
    { filename: publicReader, code: `import { studyDayOf } ${learning}`, errors: [behaviour] },
    {
      filename: stored,
      code: persisting + "import { uploadUrlLifetime } from './UploadRules.js'",
      errors: [behaviour],
    },
    {
      filename: '/repo/packages/backend/src/runtime/jobs/JobBacklogReader.ts',
      code: "import { jobBacklogStatements } from './JobBacklogStatements.js'\nimport { rule } from './RetryPolicy.js'",
      errors: [behaviour],
    },
    {
      filename: '/repo/packages/backend/src/runtime/storage/StoredFilesStatements.ts',
      code: "import { ContentUploadRejected } from './UploadErrors.js'",
      errors: [behaviour],
    },
    {
      filename: stored,
      code:
        persisting +
        "function* build() { const statements = yield* storedFilesStatements\nStoredFiles.of({ change: Effect.fn('StoredFiles.change')(function* (id) { yield* statements.add(id)\nyield* statements.addEvent(id) }) }) }",
      errors: [{ messageId: 'history' }],
    },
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
