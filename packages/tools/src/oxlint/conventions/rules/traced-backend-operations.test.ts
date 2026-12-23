import { RuleTester } from 'oxlint/plugins-dev'

import { tracedBackendOperationsRule } from './traced-backend-operations.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })

const command = '/repo/packages/backend/src/modules/preparation/application/SelectPathCommand.ts'
const query = '/repo/packages/backend/src/modules/exam-calendar/application/GoalOptionsQuery.ts'
const reader = '/repo/packages/backend/src/modules/written-study/infrastructure/SqlStudyReader.ts'

const module = '/repo/packages/backend/src/modules/mock-exams'
const finish = `${module}/application/FinishAttemptCommand.ts`
const handler = `${module}/jobs/AttemptDeadlineHandler.ts`
const adapter = `${module}/infrastructure/persistence/SqlAttemptReader.ts`
const service = `${module}/application/LearnerData.ts`
const runtimeService = '/repo/packages/backend/src/runtime/storage/StoredFiles.ts'

const traced = (name: string, span: string) =>
  `export const ${name} = Effect.fn('${span}')(function* () {})`

const port = (method: string) =>
  `AttemptReader.of({ find: ${method} }); Option.of({ value: () => 1 })`

const contract = (owner: string, method: string) =>
  `export class ${owner} extends Context.Service<${owner}, {readonly check: () => Effect.Effect<void>}>()('backend/x/${owner}') {static readonly layer = Layer.succeed(${owner}, ${owner}.of({check: ${method}}))}`

const untraced = { messageId: 'untraced' }
const misnamed = { messageId: 'misnamed' }

tester.run('conventions/traced-backend-operations', tracedBackendOperationsRule, {
  valid: [
    { filename: finish, code: traced('execute', 'FinishAttemptCommand.execute') },
    { filename: handler, code: traced('handle', 'AttemptDeadlineHandler.handle') },
    {
      filename: adapter,
      code:
        "import { Effect, Option } from 'effect'; " +
        port("Effect.fn('SqlAttemptReader.find')(fn)"),
    },
    {
      filename: adapter,
      code: "AttemptReader.of({ find: query.pipe(Effect.withSpan('SqlAttemptReader.find')) })",
    },
    { filename: service, code: contract('LearnerData', "Effect.fn('LearnerData.check')(fn)") },
    {
      filename: runtimeService,
      code: contract('StoredFiles', "Effect.fn('StoredFiles.check')(fn)"),
    },
    {
      code: "export const selectPath = Effect.fn('Preparation.selectPath')(function* () {})",
      filename: command,
    },
    {
      code: "export const getGoalOptions = Effect.fn('ExamCalendar.getGoalOptions')(function* () {})",
      filename: query,
    },
    {
      code: "StudyReader.of({ documents: Effect.fn('StudyReader.documents')(function* () {}) })",
      filename: reader,
    },
    {
      code: 'export const policy = () => Effect.void',
      filename: '/repo/packages/backend/src/lib/x.ts',
    },
    {
      code: 'export const requirePathAccess = () => Effect.void',
      filename: '/repo/packages/backend/src/modules/preparation/application/PathAccessPolicy.ts',
    },
  ],
  invalid: [
    { filename: finish, code: 'export const execute = () => Effect.void', errors: [untraced] },
    { filename: finish, code: 'export function execute() {}', errors: [untraced] },
    { filename: finish, code: traced('execute', 'FinishAttempt.execute'), errors: [misnamed] },
    { filename: handler, code: 'export const handle = run', errors: [untraced] },
    {
      filename: adapter,
      code: "import { Effect, Option } from 'effect'; " + port('() => Effect.void'),
      errors: [untraced],
    },
    { filename: adapter, code: 'AttemptReader.of({ find: statements.find })', errors: [untraced] },
    {
      filename: adapter,
      code: 'AttemptReader.of({ find: Effect.fnUntraced(fn) })',
      errors: [untraced],
    },
    {
      filename: adapter,
      code: "Layer.succeed(AttemptReader, { find: Effect.fn('AttemptReader.find')(fn) })",
      errors: [misnamed],
    },
    { filename: service, code: contract('LearnerData', '() => Effect.void'), errors: [untraced] },
    {
      filename: runtimeService,
      code: contract('StoredFiles', "Effect.fn('Files.check')(fn)"),
      errors: [misnamed],
    },
    {
      filename: command.replace('Command.ts', 'Service.ts'),
      code: "export class Access extends Context.Service<Access, {readonly check: () => Effect.Effect<void>}>()('api/modules/preparation/Access') {static readonly layer = Layer.succeed(Access, Access.of({check: () => Effect.void}))}",
      errors: [{ messageId: 'untraced' }],
    },
    {
      filename: command,
      code: 'export const save = Effect.gen(fn)',
      errors: [{ messageId: 'untraced' }],
    },
    ...['AuthAccountService', 'S3StorageService', 'HttpAccessService', 'AuthProfileRepository'].map(
      adapter => ({
        filename: reader.replace('SqlStudyReader', adapter),
        code: 'Access.of({ run: () => Effect.void })',
        errors: [{ messageId: 'untraced' as const }],
      }),
    ),
    {
      filename: command.replace('Command.ts', 'Service.ts'),
      code: "export class Access extends Context.Service<Access, {readonly one: () => Effect.Effect<void>, readonly two: () => Effect.Effect<void>}>()('api/modules/preparation/Access') {static readonly layer = Layer.succeed(Access, Access.of({one: Effect.fn('Access.two')(fn), two: Effect.fn('Access.one')(fn)}))}",
      errors: [{ messageId: 'misnamed' }, { messageId: 'misnamed' }],
    },
    {
      filename: '/repo/packages/backend/src/modules/preparation/application/reminders/SendJob.ts',
      code: 'export const sendReminder = () => Effect.gen(function* () {})',
      errors: [{ messageId: 'untraced' }],
    },
    {
      filename: '/repo/packages/backend/src/modules/preparation/application/goals/ChangeCommand.ts',
      code: 'export const changeGoal = () => Effect.gen(function* () {})',
      errors: [{ messageId: 'untraced' }],
    },

    {
      code: 'export const selectPath = () => Effect.gen(function* () {})',
      filename: command,
      errors: [
        {
          messageId: 'untraced',
          data: { name: 'selectPath', span: 'Preparation.selectPath' },
        },
      ],
    },
    {
      code: 'StudyReader.of({ documents: (userId) => sql`SELECT 1` })',
      filename: reader,
      errors: [
        {
          messageId: 'untraced',
          data: { name: 'documents', span: 'StudyReader.documents' },
        },
      ],
    },
    {
      code: "StudyReader.of({ documents: Effect.fn('StudyReader.document')(function* () {}) })",
      filename: reader,
      errors: [
        {
          messageId: 'misnamed',
          data: { name: 'documents', span: 'StudyReader.documents' },
        },
      ],
    },
  ],
})
