import { RuleTester } from 'oxlint/plugins-dev'

import { legacyModules } from '../../architecture-policy.ts'
import { serviceVariableNamesRule } from './service-variable-names.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'name' }
const [legacy = ''] = legacyModules

const command =
  '/repo/packages/backend/src/modules/material-updates/application/ArchivePathCommand.ts'

const legacyCommand = `/repo/packages/backend/src/modules/${legacy}/application/ACommand.ts`
const backend = '/repo/packages/backend/src/modules/gamification/application/AwardCommand.ts'
const worker = '/repo/apps/worker/src/worker.ts'

const run = (body: string) => `function* run() { ${body} }`

tester.run('conventions/service-variable-names', serviceVariableNamesRule, {
  valid: [
    {
      filename: '/repo/packages/backend/src/testing/legacy/Fixtures.ts',
      code: run('const tx = yield* Transaction'),
    },
    { filename: command, code: run('const preparationReader = yield* PreparationReader') },
    {
      filename: command,
      code: run('const examCalendarRepository = yield* ExamCalendarRepository'),
    },
    { filename: command, code: run('const materialReader = yield* oralMaterialReader') },
    { filename: command, code: run('const sql = yield* SqlClient.SqlClient') },
    { filename: command, code: run('const tx = yield* Transaction') },
    {
      filename: '/repo/apps/platform/src/lib/client.ts',
      code: run('const reader = yield* PreparationReader'),
    },
    { filename: backend, code: run('const transaction = yield* Transaction') },
    { filename: backend, code: run('const learningRewards = yield* LearningRewards') },
    { filename: backend, code: run('const sql = yield* SqlClient.SqlClient') },
    { filename: backend, code: run('const fileSystem = yield* FileSystem.FileSystem') },
    { filename: backend, code: run('const eliBuildQueue = yield* EliBuildQueue') },
    { filename: backend, code: run('const sqlStore = yield* SQLStore') },
    { filename: backend, code: run('const now = yield* DateTime.now') },
    { filename: backend, code: run('const limit = yield* MAX_LIMIT') },
    { filename: backend, code: run('const value = yield* effect') },
    { filename: backend, code: run('const { publish } = yield* LearningRewards') },
    { filename: backend, code: run('const result = yield* repository.find()') },
  ],
  invalid: [
    {
      filename: '/repo/packages/backend/src/testing/legacy/Fixtures.ts',
      code: run('const repo = yield* ExamCalendarRepository'),
      errors: [error],
    },
    { filename: command, code: run('const reader = yield* PreparationReader'), errors: [error] },
    { filename: command, code: run('const repo = yield* ExamCalendarRepository'), errors: [error] },
    { filename: command, code: run('const mail = yield* EmailService'), errors: [error] },
    {
      filename: legacyCommand,
      code: run('const repo = yield* ExamCalendarRepository'),
      errors: [error],
    },
    {
      filename: backend,
      code: run('const tx = yield* Transaction; return tx.run(effect)'),
      output: run('const transaction = yield* Transaction; return transaction.run(effect)'),
      errors: [error],
    },
    {
      filename: worker,
      code: run('const rewards = yield* LearningRewards; return { rewards }'),
      output: run(
        'const learningRewards = yield* LearningRewards; return { rewards: learningRewards }',
      ),
      errors: [error],
    },
    {
      filename: backend,
      code: run('const files = yield* FileSystem.FileSystem'),
      output: run('const fileSystem = yield* FileSystem.FileSystem'),
      errors: [error],
    },
    {
      filename: backend,
      code: run('const client = yield* SqlClient.SqlClient'),
      output: run('const sql = yield* SqlClient.SqlClient'),
      errors: [error],
    },
    {
      filename: backend,
      code: run('const repo = yield* XpRepository; function f(xpRepository) { return repo }'),
      output: null,
      errors: [error],
    },
    {
      filename: backend,
      code: `const transaction = 1; ${run('const tx = yield* Transaction; return tx')}`,
      output: null,
      errors: [error],
    },
  ],
})
