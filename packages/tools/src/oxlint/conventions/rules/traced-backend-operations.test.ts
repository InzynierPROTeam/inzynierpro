import { RuleTester } from 'oxlint/plugins-dev'

import { tracedBackendOperationsRule } from './traced-backend-operations.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })

const query = '/repo/packages/backend/src/modules/exam-calendar/application/GoalOptionsQuery.ts'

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
const decider = `${module}/domain/MockExamAttemptDecider.ts`
const importPort = "import { AttemptReader } from '../../application/ports/AttemptReader.js'\n"
const find = "{ find: Effect.fn('MockExams.SqlAttemptReader.find')(fn) }"

const implemented = (value: string) =>
  `${importPort}export const layer = Layer.effect(AttemptReader, Effect.gen(function* () { ${value} }))`

const misnamed = { messageId: 'misnamed' }

tester.run('conventions/traced-backend-operations', tracedBackendOperationsRule, {
  valid: [
    { filename: finish, code: traced('execute', 'MockExams.FinishAttemptCommand.execute') },
    { filename: handler, code: traced('handle', 'MockExams.AttemptDeadlineHandler.handle') },
    {
      filename: adapter,
      code:
        "import { Effect, Option } from 'effect'; " +
        port("Effect.fn('MockExams.SqlAttemptReader.find')(fn)"),
    },
    {
      filename: adapter,
      code: "AttemptReader.of({ find: query.pipe(Effect.withSpan('MockExams.SqlAttemptReader.find')) })",
    },
    {
      filename: service,
      code: contract('LearnerData', "Effect.fn('MockExams.LearnerData.check')(fn)"),
    },
    {
      filename: runtimeService,
      code: contract('StoredFiles', "Effect.fn('Storage.StoredFiles.check')(fn)"),
    },

    {
      code: "export const getGoalOptions = Effect.fn('ExamCalendar.getGoalOptions')(function* () {})",
      filename: query,
    },

    {
      code: 'export const policy = () => Effect.void',
      filename: '/repo/packages/backend/src/lib/x.ts',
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
      code: "export const transitionAttempt = Effect.fn('MockExams.AttemptTransition.transitionAttempt')(run)",
    },
    { filename: transition, code: "const expire = Effect.fn('expire')(run)" },
    { filename: policy, code: 'export const changeAnswer = Effect.fnUntraced(run)' },
    { filename: policy, code: 'export const deadlineOf = (attempt) => attempt.deadline' },
    { filename: decider, code: traced('decide', 'MockExams.MockExamAttemptDecider.decide') },
    { filename: decider, code: 'export const evolve = (attempt, event) => attempt' },
  ],
  invalid: [
    { filename: finish, code: 'export const execute = () => Effect.void', errors: [untraced] },
    ...[
      `const methods = ${find}\nreturn AttemptReader.of(methods)`,
      'return AttemptReader.of(makeMethods())',
      'return AttemptReader.of({ ...methods })',
      `return AttemptReader.of({ [name]: Effect.fn('MockExams.SqlAttemptReader.find')(fn) })`,
      `return AttemptReader.of({ 'find': Effect.fn('MockExams.SqlAttemptReader.find')(fn) })`,
    ].map(value => ({ filename: adapter, code: implemented(value), errors: [literal] })),
    { filename: finish, code: 'export function execute() {}', errors: [untraced] },
    { filename: finish, code: traced('execute', 'FinishAttempt.execute'), errors: [misnamed] },
    { filename: handler, code: 'export const handle = run', errors: [untraced] },
    {
      filename: finish,
      code: traced('execute', 'FinishAttemptCommand.execute'),
      errors: [misnamed],
    },
    {
      filename: decider,
      code: 'export const decide = (attempt, command) => deciders[command._tag](attempt)',
      errors: [untraced],
    },
    {
      filename: decider,
      code: traced('decide', 'MockExamAttemptDecider.decide'),
      errors: [misnamed],
    },
    {
      filename: decider,
      code: [
        traced('decide', 'MockExams.MockExamAttemptDecider.decide'),
        traced('evolve', 'MockExams.MockExamAttemptDecider.wrongName'),
      ].join('\n'),
      errors: [misnamed],
    },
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
        contract('LearnerData', "Effect.fn('MockExams.LearnerData.check')(fn)") +
        "\nexport const forget = Effect.fn('forget')(run)",
      errors: [misnamed],
    },
  ],
})
