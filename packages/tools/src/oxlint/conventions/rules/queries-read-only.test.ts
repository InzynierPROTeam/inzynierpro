import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { RuleTester } from 'oxlint/plugins-dev'
import { afterAll } from 'vitest'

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
const scratch = mkdtempSync(join(tmpdir(), 'inzpro-queries-'))
const source = (path: string) => join(scratch, 'packages/backend/src', path)

const fixtures = {
  'modules/sources/public.ts':
    "export { SourceAccess } from './application/SourceAccess.js'\nexport { SourceIntake } from './application/SourceIntake.js'\n",
  'modules/sources/application/SourceAccess.ts':
    "import { SourceReader } from './ports/SourceReader.js'\n\nexport const SourceAccess = SourceReader\n",
  'modules/sources/application/SourceIntake.ts':
    "import { SourceRepository } from './ports/SourceRepository.js'\n\nexport const SourceIntake = SourceRepository\n",
  'workflows/publishing/application/Publishing.ts':
    "import { SourceIntake } from '~backend/modules/sources/public.js'\n\nexport const Publishing = SourceIntake\n",
  'workflows/publishing/application/Mixed.ts':
    "import { SourceIntake } from '~backend/modules/sources/public.js'\nimport { SourceAccess } from '~backend/modules/sources/public.js'\n\nexport const Mixed = [SourceIntake, SourceAccess]\n",
}

for (const [path, code] of Object.entries(fixtures)) {
  mkdirSync(dirname(source(path)), { recursive: true })
  writeFileSync(source(path), code)
}

afterAll(() => {
  rmSync(scratch, { recursive: true, force: true })
})

const workflowQuery = source('workflows/publishing/application/StatusQuery.ts')
const indirect = { messageId: 'indirect' }

tester.run('conventions/queries-read-only', queriesReadOnlyRule, {
  valid: [
    {
      filename: workflowQuery,
      code: "import { SourceAccess } from '~backend/modules/sources/public.js'",
    },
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
      filename: workflowQuery,
      code: "import { Mixed } from './Mixed.js'",
      errors: [indirect],
    },
    {
      filename: workflowQuery,
      code: "import { SourceIntake } from '~backend/modules/sources/public.js'",
      errors: [indirect],
    },
    {
      filename: workflowQuery,
      code: "import * as sources from '~backend/modules/sources/public.js'",
      errors: [indirect],
    },
    {
      filename: workflowQuery,
      code: "import { Publishing } from '~backend/workflows/publishing/application/Publishing.js'",
      errors: [indirect],
    },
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
