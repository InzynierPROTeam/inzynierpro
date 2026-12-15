import { fileURLToPath } from 'node:url'

import { RuleTester } from 'oxlint/plugins-dev'

import { queriesReadOnlyRule } from './queries-read-only.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const filename = '/repo/apps/api/src/modules/study/documents.query.ts'

const staff = fileURLToPath(
  new URL(
    '../../../../../../apps/api/src/modules/staff/application/read.query.ts',
    import.meta.url,
  ),
)

const error = { messageId: 'write' }

tester.run('conventions/queries-read-only', queriesReadOnlyRule, {
  valid: [
    {
      filename,
      code: "import {FileStorage} from './file-storage.service.js'; function* read(){ const storage = yield* FileStorage; yield* storage.signedGetUrl(key) }",
    },
    {
      filename: staff,
      code: "import { TeamMemberService } from './require-team-member.service.js'",
    },
    { filename, code: "import { StudyReader } from './study.reader.js'" },
    { filename, code: "import { requirePathAccess } from '../preparation/path-access.policy.js'" },
    {
      filename: filename.replace('.query.ts', '.command.ts'),
      code: "import { PreparationRepository } from '../preparation/preparation.repository.js'",
    },
    {
      filename: filename.replace('.query.ts', '.query.test.ts'),
      code: "import { PreparationRepository } from '../preparation/preparation.repository.js'",
    },
  ],
  invalid: [
    {
      filename: staff,
      code: "import { AccountSessions } from '~api/modules/account-deletion/application/account-sessions.service.js'",
      errors: [{ messageId: 'indirect' }],
    },
    {
      filename,
      code: "import {FileStorage as Storage} from './file-storage.service.js'; function* read(){ const bucket = yield* Storage; yield* bucket.remove(key) }",
      errors: [error],
    },
    {
      filename: staff,
      code: "import { PathLearningStateService } from '~api/modules/path-reset/application/path-learning-state.service.js'",
      errors: [{ messageId: 'indirect' }],
    },
    {
      filename: staff,
      code: "import { Queue } from './activity.queue.js'",
      errors: [error],
    },
    {
      filename: staff,
      code: "import { StaffActivityService } from './staff-activity.service.js'",
      errors: [{ messageId: 'indirect' }],
    },
    {
      filename: staff.replace('.query.', '.projection.'),
      code: "import { StaffActivityService } from '~api/modules/staff/application/staff-activity.service.js'",
      errors: [{ messageId: 'indirect' }],
    },
    {
      filename: filename.replace('documents.query.ts', 'path-access.policy.ts'),
      code: "import { PreparationRepository } from './preparation.repository.js'",
      errors: [error],
    },
    {
      filename,
      code: "import { PreparationRepository as Repository } from '~api/modules/preparation/preparation.repository.js'",
      errors: [error],
    },
    {
      filename,
      code: "import type { StudyRepository } from './study.repository'",
      errors: [error],
    },
    { filename, code: "import * as write from './study.repository.postgres.ts'", errors: [error] },
    { filename, code: "const write = import('./record-activity.command.js')", errors: [error] },
    { filename, code: "const write = require('./study.repository.js')", errors: [error] },
  ],
})
