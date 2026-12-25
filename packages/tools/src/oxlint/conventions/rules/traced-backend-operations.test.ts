import { RuleTester } from 'oxlint/plugins-dev'

import { tracedBackendOperationsRule } from './traced-backend-operations.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })

const command =
  '/repo/packages/backend/src/modules/material-updates/application/SelectPathCommand.ts'

const query = '/repo/packages/backend/src/modules/exam-calendar/application/GoalOptionsQuery.ts'

const reader =
  '/repo/packages/backend/src/modules/submission-processing/infrastructure/SqlStudyReader.ts'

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
const construction = { messageId: 'construction' }
const literal = { messageId: 'literal' }
const transition = `${module}/application/AttemptTransition.ts`
const policy = `${module}/domain/AttemptClockPolicy.ts`
const importPort = "import { AttemptReader } from '../../application/ports/AttemptReader.js'\n"
const find = "{ find: Effect.fn('SqlAttemptReader.find')(fn) }"

const implemented = (value: string) =>
  `${importPort}export const layer = Layer.effect(AttemptReader, Effect.gen(function* () { ${value} }))`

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
      code: "export const selectPath = Effect.fn('MaterialUpdates.selectPath')(function* () {})",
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
      filename:
        '/repo/packages/backend/src/modules/material-updates/application/PathAccessPolicy.ts',
    },
    { filename: adapter, code: implemented(`return AttemptReader.of(${find})`) },
    {
      filename: adapter,
      code: `${importPort}const make = Effect.sync(() => AttemptReader.of(${find}))\nexport const layer = Layer.effect(AttemptReader, make)`,
    },
    {
      filename: adapter,
      code: `${importPort}export const layer = Layer.succeed(AttemptReader, AttemptReader.of(${find}))`,
    },
    {
      filename: transition,
      code: "export const transitionAttempt = Effect.fn('AttemptTransition.transitionAttempt')(run)",
    },
    { filename: transition, code: "const expire = Effect.fn('expire')(run)" },
    { filename: policy, code: 'export const changeAnswer = Effect.fnUntraced(run)' },
    { filename: policy, code: 'export const deadlineOf = (attempt) => attempt.deadline' },
  ],
  invalid: [
    { filename: finish, code: 'export const execute = () => Effect.void', errors: [untraced] },
    ...[
      `const methods = ${find}\nreturn AttemptReader.of(methods)`,
      'return AttemptReader.of(makeMethods())',
      'return AttemptReader.of({ ...methods })',
      `return AttemptReader.of({ [name]: Effect.fn('SqlAttemptReader.find')(fn) })`,
      `return AttemptReader.of({ 'find': Effect.fn('SqlAttemptReader.find')(fn) })`,
    ].map(value => ({ filename: adapter, code: implemented(value), errors: [literal] })),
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
      code: "export class Access extends Context.Service<Access, {readonly check: () => Effect.Effect<void>}>()('api/modules/material-updates/Access') {static readonly layer = Layer.succeed(Access, Access.of({check: () => Effect.void}))}",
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
      code: "export class Access extends Context.Service<Access, {readonly one: () => Effect.Effect<void>, readonly two: () => Effect.Effect<void>}>()('api/modules/material-updates/Access') {static readonly layer = Layer.succeed(Access, Access.of({one: Effect.fn('Access.two')(fn), two: Effect.fn('Access.one')(fn)}))}",
      errors: [{ messageId: 'misnamed' }, { messageId: 'misnamed' }],
    },
    {
      filename:
        '/repo/packages/backend/src/modules/material-updates/application/reminders/SendJob.ts',
      code: 'export const sendReminder = () => Effect.gen(function* () {})',
      errors: [{ messageId: 'untraced' }],
    },
    {
      filename:
        '/repo/packages/backend/src/modules/material-updates/application/goals/ChangeCommand.ts',
      code: 'export const changeGoal = () => Effect.gen(function* () {})',
      errors: [{ messageId: 'untraced' }],
    },

    {
      code: 'export const selectPath = () => Effect.gen(function* () {})',
      filename: command,
      errors: [
        {
          messageId: 'untraced',
          data: { name: 'selectPath', span: 'MaterialUpdates.selectPath' },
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
    ...[
      implemented(`return ${find}`),
      implemented(`if (flag) { return ${find} } return AttemptReader.of(${find})`),
      `${importPort}export const layer = Layer.succeed(AttemptReader, ${find})`,
      `${importPort}export const layer = Layer.effect(AttemptReader, Effect.succeed(${find}))`,
    ].map(code => ({ filename: adapter, code, errors: [construction] })),
    {
      filename: transition,
      code: "export const transitionAttempt = Effect.fn('Attempt.transition')(run)",
      errors: [misnamed],
    },
    {
      filename: policy,
      code: "const changeAnswer = Effect.fn('changeAnswer')(run)\nexport { changeAnswer }",
      errors: [misnamed],
    },
    {
      filename: service,
      code:
        contract('LearnerData', "Effect.fn('LearnerData.check')(fn)") +
        "\nexport const forget = Effect.fn('forget')(run)",
      errors: [misnamed],
    },
  ],
})
