import { fileURLToPath } from 'node:url'

import { RuleTester } from 'oxlint/plugins-dev'

import { queriesReadOnlyRule } from './queries-read-only.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const filename = '/repo/packages/backend/src/modules/study/DocumentsQuery.ts'

const staff = fileURLToPath(
  new URL(
    '../../../../../../packages/backend/src/modules/staff/application/ReadQuery.ts',
    import.meta.url,
  ),
)

const error = { messageId: 'write' }

tester.run('conventions/queries-read-only', queriesReadOnlyRule, {
  valid: [
    {
      filename,
      code: "import {FileStorage} from './FileStorageService.js'; function* read(){ const storage = yield* FileStorage; yield* storage.signedGetUrl(key) }",
    },
    {
      filename: staff,
      code: "import { TeamMemberService } from './RequireTeamMemberService.js'",
    },
    { filename, code: "import { StudyReader } from './StudyReader.js'" },
    { filename, code: "import { requirePathAccess } from '../preparation/PathAccessPolicy.js'" },
    {
      filename: filename.replace('Query.ts', 'Command.ts'),
      code: "import { PreparationRepository } from '../preparation/PreparationRepository.js'",
    },
    {
      filename: filename.replace('Query.ts', 'Query.test.ts'),
      code: "import { PreparationRepository } from '../preparation/PreparationRepository.js'",
    },
  ],
  invalid: [
    {
      filename: staff,
      code: "import { AccountSessions } from '~backend/modules/account-deletion/application/AccountSessionsService.js'",
      errors: [{ messageId: 'indirect' }],
    },
    {
      filename,
      code: "import {FileStorage as Storage} from './FileStorageService.js'; function* read(){ const bucket = yield* Storage; yield* bucket.remove(key) }",
      errors: [error],
    },
    {
      filename: staff,
      code: "import { PathLearningStateService } from '~backend/modules/path-reset/application/PathLearningStateService.js'",
      errors: [{ messageId: 'indirect' }],
    },
    {
      filename: staff,
      code: "import { Queue } from './ActivityQueue.js'",
      errors: [error],
    },
    {
      filename: staff,
      code: "import { StaffActivityService } from './StaffActivityService.js'",
      errors: [{ messageId: 'indirect' }],
    },
    {
      filename: staff.replace('Query.ts', 'Projection.ts'),
      code: "import { StaffActivityService } from '~backend/modules/staff/application/StaffActivityService.js'",
      errors: [{ messageId: 'indirect' }],
    },
    {
      filename: filename.replace('DocumentsQuery.ts', 'PathAccessPolicy.ts'),
      code: "import { PreparationRepository } from './PreparationRepository.js'",
      errors: [error],
    },
    {
      filename,
      code: "import { PreparationRepository as Repository } from '~backend/modules/preparation/PreparationRepository.js'",
      errors: [error],
    },
    {
      filename,
      code: "import type { StudyRepository } from './StudyRepository'",
      errors: [error],
    },
    {
      filename,
      code: "import * as write from '../study/infrastructure/SqlStudyRepository.ts'",
      errors: [error],
    },
    { filename, code: "const write = import('./RecordActivityCommand.js')", errors: [error] },
    { filename, code: "const write = require('./StudyRepository.js')", errors: [error] },
  ],
})
