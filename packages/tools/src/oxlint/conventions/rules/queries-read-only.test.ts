import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { RuleTester } from 'oxlint/plugins-dev'
import { afterAll } from 'vitest'

import { queriesReadOnlyRule } from './queries-read-only.ts'
import { scratchBackend } from './scratch-backend.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const filename = '/repo/packages/backend/src/modules/study/DocumentsQuery.ts'

const backendQuery = fileURLToPath(
  new URL(
    '../../../../../../packages/backend/src/modules/scratch-profiles/application/ReadQuery.ts',
    import.meta.url,
  ),
)

const error = { messageId: 'write' }
const query = '/repo/packages/backend/src/modules/study/application/DocumentsQuery.ts'
const storedFiles = "import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'\n"

const readingRuntime = [
  {
    filename: query,
    code: `${storedFiles}type Pending = Effect.Success<ReturnType<StoredFiles['Service']['findPending']>>`,
  },
  {
    filename: query,
    code: `${storedFiles}function* read() { const files = yield* StoredFiles; yield* files.pdf(id) }`,
  },
  {
    filename: query,
    code: `${storedFiles}function* read() { yield* (yield* StoredFiles).locations(ids) }`,
  },
]

const writingRuntime = [
  `${storedFiles}function* read() { const storedFiles = yield* StoredFiles; yield* storedFiles.removePending(key) }`,
  `${storedFiles}function* read() { yield* (yield* StoredFiles).add(asset) }`,
  `${storedFiles}const read = StoredFiles.use(files => files.removePending(key))`,
  `${storedFiles}const read = Effect.flatMap(StoredFiles, files => files.removePending(key))`,
  `${storedFiles}function* read() { const files = yield* StoredFiles; yield* drop(files) }`,
  `${storedFiles}function* read() { let files; files = yield* StoredFiles }`,
  "import { FileUploads } from '~backend/runtime/storage/FileUploads.js'",
  "import { EmailDelivery } from '~backend/runtime/email/EmailDelivery.js'",
].map(code => ({ filename: query, code, errors: [error] }))

const writingMapper = {
  filename: '/repo/packages/backend/src/modules/study/http/SharedResponseMapper.ts',
  code: "import { saveDraft } from '../application/SaveDraftCommand.js'",
  errors: [error],
}

const scratch = mkdtempSync(join(tmpdir(), 'inzpro-queries-'))
const source = (path: string) => join(scratch, 'packages/backend/src', path)

const scratchQuery = source('modules/scratch-profiles/application/ReadQuery.ts')

const fixtures = {
  'modules/scratch-profiles/application/LearnerDataService.ts':
    "import { LearnerRepository } from './ports/LearnerRepository.js'\n\nexport const StreakDataService = LearnerRepository\n",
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

const persistence = 'modules/work/infrastructure/persistence'

const writeClauses = {
  Insert: 'INSERT INTO ${works} VALUES (1)',
  Update: 'UPDATE ${works} SET name = 1',
  Delete: 'DELETE FROM ${works}',
  Merge: 'MERGE INTO ${works} USING ${drafts} ON true WHEN MATCHED THEN DO NOTHING',
  Truncate: 'TRUNCATE ${works}',
  Upsert: 'insert into ${works} values (1) on conflict do update set name = 1',
  LockingUpdate: 'UPDATE ${works} SET name = (SELECT 1 FROM ${drafts} FOR UPDATE)',
}

const statementsSource = scratchBackend({
  [`${persistence}/WorkReadStatements.ts`]: `
    export const findWork = sql\`SELECT updated_at FROM \${works}\`
    export const lockWork = sql\`SELECT 1 FROM \${works} FOR NO KEY UPDATE\`
    export const claimWork = sql\`SELECT 1 FROM \${works} AS w FOR UPDATE OF w SKIP LOCKED\`
  `,
  ...Object.fromEntries(
    Object.entries(writeClauses).map(([name, clause]) => [
      `${persistence}/${name}Statements.ts`,
      `export const run = sql\`${clause}\`\n`,
    ]),
  ),
  [`${persistence}/UnsafeStatements.ts`]:
    "export const run = sql => sql.unsafe('DELETE FROM works')\n",
  [`${persistence}/MixedStatements.ts`]: `
    export const findWork = sql\`SELECT 1 FROM \${works}\`
    export const forgetWork = sql\`DELETE FROM \${works}\`
  `,
  [`${persistence}/ImportingStatements.ts`]:
    "import { run } from './InsertStatements.js'\n\nexport const save = () => run\n",
  [`${persistence}/ReexportStatements.ts`]: "export * from './ImportingStatements.js'\n",
  [`${persistence}/FirstStatements.ts`]: "export * from './SecondStatements.js'\n",
  [`${persistence}/SecondStatements.ts`]: "export * from './FirstStatements.js'\n",
  'modules/work/infrastructure/helpers.ts':
    "export { run } from './persistence/InsertStatements.js'\n",
})

const workReader = statementsSource(`${persistence}/SqlWorkReader.ts`)
const runtimeReader = statementsSource('runtime/jobs/BacklogReader.ts')

const sqlReader = statementsSource(
  'modules/submissions/infrastructure/persistence/SqlOralStudyReader.ts',
)

const readerError = { messageId: 'reader' }

const importing = (name: string) => `import { run } from './${name}.js'`

const workflowQuery = source('workflows/publishing/application/StatusQuery.ts')
const indirect = { messageId: 'indirect' }

tester.run('conventions/queries-read-only', queriesReadOnlyRule, {
  valid: [
    ...readingRuntime,
    {
      filename: query,
      code: "import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'",
    },
    {
      filename: '/repo/packages/backend/src/modules/work/application/WorkStatusQuery.ts',
      code: "import { SessionCommand } from '../domain/SessionCommand.js'",
    },
    { filename: workReader, code: "import { findWork } from './WorkReadStatements.js'" },
    { filename: workReader, code: "import { run } from './FirstStatements.js'" },
    { filename: workReader, code: "import type { Run } from './InsertStatements.js'" },
    {
      filename: workReader,
      code: "import { WorkReader } from '../../application/ports/WorkReader.js'",
    },
    { filename: sqlReader, code: "import { findWork } from './MixedStatements.js'" },
    {
      filename: filename,
      code: "import { ReviewSchedulerService } from './ReviewSchedulerService.js'; import type { SchedulerClock } from './SchedulerClock.js'",
    },
    {
      filename: workflowQuery,
      code: "import { SourceAccess } from '~backend/modules/sources/public.js'",
    },
    {
      filename,
      code: "import {FileStorage} from './FileStorage.js'; function* read(){ const storage = yield* FileStorage; yield* storage.signedGetUrl(key) }",
    },
    {
      filename: backendQuery,
      code: "import { StreakReader } from './StreakReader.js'",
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
    ...writingRuntime,
    {
      filename: query,
      code: "import { Transaction } from '~backend/runtime/database/Transaction.js'",
      errors: [error],
    },
    writingMapper,
    ...[
      ...Object.keys(writeClauses).map(name => importing(`${name}Statements`)),
      importing('UnsafeStatements'),
      importing('ImportingStatements'),
      "import { findWork } from './MixedStatements.js'",
      "import * as statements from './MixedStatements.js'",
      "import { run } from '~backend/modules/work/infrastructure/persistence/InsertStatements.js'",
      "import { run } from '../helpers.js'",
      "export { run } from './InsertStatements.js'",
      "const statements = import('./InsertStatements.js')",
    ].map(code => ({ filename: workReader, code, errors: [readerError] })),
    {
      filename: workReader,
      code: importing('ReexportStatements'),
      errors: [
        {
          messageId: 'reader',
          data: {
            chain: './ReexportStatements.js -> ./ImportingStatements.js -> ./InsertStatements.js',
          },
        },
      ],
    },
    {
      filename: workReader,
      code: 'export const forget = sql`DELETE FROM ${works}`',
      errors: [{ messageId: 'reader', data: { chain: 'its own SQL' } }],
    },
    {
      filename: runtimeReader,
      code: "import { run } from '~backend/modules/work/infrastructure/persistence/InsertStatements.js'",
      errors: [readerError],
    },
    {
      filename: sqlReader,
      code: "import { WorkRepository } from '../../application/ports/WorkRepository.js'",
      errors: [error],
    },
    {
      filename: workReader,
      code: "import { WorkRepository } from '../../application/ports/WorkRepository.js'",
      errors: [error],
    },
    {
      filename: '/repo/packages/backend/src/modules/work/application/WorkStatusQuery.ts',
      code: "import { DeadlineScheduler } from './ports/DeadlineScheduler.js'",
      errors: [error],
    },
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
      filename: backendQuery,
      code: "import { AccountSessions } from '~backend/modules/identity/application/AccountSessions.js'",
      errors: [{ messageId: 'indirect' }],
    },
    {
      filename,
      code: "import {FileStorage as Storage} from './FileStorage.js'; function* read(){ const bucket = yield* Storage; yield* bucket.remove(key) }",
      errors: [error],
    },
    {
      filename: backendQuery,
      code: "import { Queue } from './ActivityQueue.js'",
      errors: [error],
    },
    {
      filename: scratchQuery,
      code: "import { StreakDataService } from './LearnerDataService.js'",
      errors: [{ messageId: 'indirect' }],
    },
    {
      filename: scratchQuery.replace('Query.ts', 'Projection.ts'),
      code: "import { StreakDataService } from '~backend/modules/scratch-profiles/application/LearnerDataService.js'",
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
    {
      filename: filename.replace('DocumentsQuery', 'application/DocumentsQuery'),
      code: "const write = import('./RecordActivityCommand.js')",
      errors: [error],
    },
    { filename, code: "const write = require('./StudyRepository.js')", errors: [error] },
  ],
})
