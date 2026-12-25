import { RuleTester } from 'oxlint/plugins-dev'

import { noSwallowedErrorsRule } from './no-swallowed-errors.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'swallowed' }
const file = (path: string) => `/repo/packages/backend/src/${path}`
const command = file('modules/study/application/StartSessionCommand.ts')

const dropping = [
  "load.pipe(Effect.catchTag('SessionNotFound', () => Effect.void))",
  "load.pipe(Effect.catchTag(['SessionNotFound', 'SqlError'], () => Effect.succeed(undefined)))",
  'load.pipe(Effect.catchTags({ SqlError: () => Effect.void }))',
  'load.pipe(Effect.catchIf(isMissing, () => Effect.void))',
  'load.pipe(Effect.catchIf(() => true, () => Effect.void))',
  'load.pipe(Effect.catchIf(() => true, () => Effect.succeed(Option.none())))',
  'Effect.exit(load).pipe(Effect.asVoid)',
  'load.pipe(Effect.result, Effect.as(1))',
  'Effect.asVoid(Effect.option(load))',
  'load.pipe(Effect.catchEager(() => Effect.void))',
  'load.pipe(Effect.catchCauseIf(isMissing, () => Effect.void))',
  'load.pipe(Effect.catchCauseFilter(filter, () => Effect.void))',
  'load.pipe(Effect.catch(() => Effect.suspend(() => Effect.void)))',
  'load.pipe(Effect.catchIf(Function.constTrue, () => Effect.succeed(Option.none())))',
  'load.pipe(Effect.catchIf(() => { return true }, () => Effect.succeed(0)))',
  'Effect.exit(load).pipe(Effect.andThen(Effect.void))',
].map(code => ({ filename: command, code: `const value = ${code}`, errors: [error] }))

const losingExpressions = [
  'Effect.exit(load).pipe(Effect.flatMap(() => Effect.void))',
  'Effect.exit(load).pipe(Effect.flatMap(_outcome => save()))',
  'load.pipe(Effect.exit, Effect.map(() => 1))',
  'load.pipe(Effect.result, Effect.andThen(Effect.succeed(1)))',
  'Effect.flatMap(Effect.exit(load), () => Effect.void)',
  "load.pipe(Effect.exit, Effect.withSpan('load'), Effect.asVoid)",
  "Effect.all([load, save], { mode: 'result' }).pipe(Effect.asVoid)",
  "Effect.all([load, save], { mode: 'result', discard: true })",
  'Effect.all([Effect.exit(load), Effect.exit(save)], { discard: true })',
  'Effect.forEach(ids, () => Effect.exit(load), { discard: true })',
  'Effect.forEach(ids, id => find(id).pipe(Effect.result), { discard: true })',
  'Effect.forEach(effects, Effect.exit, { discard: true })',
  'ids.pipe(Effect.forEach(() => Effect.option(load), { discard: true }))',
  'Effect.partition(ids, find).pipe(Effect.asVoid)',
  'load.pipe(Effect.tap(() => Effect.exit(save)))',
].map(code => ({ filename: command, code: `const value = ${code}`, errors: [error] }))

const losingStatements = [
  "yield* Effect.all([load, save], { mode: 'result' })",
  "yield* Effect.all({ load, save }, { mode: 'result', concurrency: 2 })",
  'yield* Effect.all([Effect.exit(load), Effect.option(save)])',
  'yield* Effect.forEach(ids, () => Effect.exit(load))',
  'yield* Effect.partition(ids, find)',
  "yield* load.pipe(Effect.exit, Effect.withSpan('load'))",
  "const outcomes = yield* Effect.all([load, save], { mode: 'result' })",
  'const parts = yield* Effect.partition(ids, find)',
  'const [found] = yield* Effect.partition(ids, find); use(found)',
  'const [found, failed] = yield* Effect.partition(ids, find); use(found)',
].map(code => ({ filename: command, code: `function* run() { ${code} }`, errors: [error] }))

const keeping = [
  'const [found, failed] = yield* Effect.partition(ids, find); yield* report(failed)',
  "const outcomes = yield* Effect.all([load, save], { mode: 'result' }); return outcomes",
  'yield* Effect.all([load, save])',
  'yield* Effect.forEach(ids, find, { discard: true })',
  'yield* Effect.forEach(ids, id => find(id).pipe(Effect.exit, Effect.flatMap(record)), { discard: true })',
  'yield* Effect.exit(load).pipe(Effect.flatMap(record), Effect.map(() => 1))',
  'yield* Effect.exit(load).pipe(Effect.flatMap(outcome => record(outcome)), Effect.asVoid)',
  'yield* load.pipe(Effect.exit, Effect.tap(record))',
  "yield* load.pipe(Effect.exit, Effect.andThen(Effect.logWarning('finished')))",
].map(code => ({ filename: command, code: `function* run() { ${code} }` }))

tester.run('conventions/no-swallowed-errors', noSwallowedErrorsRule, {
  valid: [
    ...keeping,
    {
      filename: command,
      code: 'function* run() { yield* load.pipe(Effect.exit, Effect.flatMap(record)) }',
    },
    {
      filename: command,
      code: 'function* run() { const found = yield* Effect.option(load); return found }',
    },
    {
      filename: command,
      code: 'const value = load.pipe(Effect.catch(() => Effect.sync(() => restore())))',
    },
    {
      filename: command,
      code: "const value = load.pipe(Effect.catchTag('SessionNotFound', () => Effect.succeed(Option.none())))",
    },
    {
      filename: command,
      code: "const value = load.pipe(Effect.catchIf(isMissing, error => Effect.logWarning('missing', error)))",
    },
    { filename: command, code: 'const value = Effect.exit(load).pipe(Effect.flatMap(record))' },
    {
      filename: command,
      code: "const value = load.pipe(Effect.catchCause(cause => Effect.logWarning('failed', cause)))",
    },
    {
      filename: command,
      code: 'const value = load.pipe(Effect.catch(error => Effect.fail(new LoadFailed({ error }))))',
    },
    {
      filename: command,
      code: 'const value = load.pipe(Effect.catch(() => { report(); return Effect.void }))',
    },
    {
      filename: command,
      code: "const value = load.pipe(Effect.catch(() => Effect.void.pipe(Effect.tap(() => Effect.logWarning('failed')))))",
    },
    {
      filename: command,
      code: 'const value = load.pipe(Effect.match({ onFailure: error => error, onSuccess: () => null }))',
    },
    {
      filename: command,
      code: 'const value = load.pipe(Effect.match({ onFailure: () => new LoadFailed(), onSuccess: () => null }))',
    },
    {
      filename: command,
      code: "import { map } from 'effect/Effect'; const value = load.pipe(map(() => 0))",
    },

    {
      filename: file('modules/study/application/StartSessionCommand.test.ts'),
      code: 'const value = load.pipe(Effect.ignore)',
    },
  ],
  invalid: [
    ...dropping,
    ...losingExpressions,
    ...losingStatements,
    ...[
      "const skip = () => Effect.void; const value = load.pipe(Effect.catchTag('A', skip))",
      'function skip() { return Effect.void } const value = load.pipe(Effect.catch(skip))',
      'function* run() { const outcome = yield* Effect.exit(load) }',
    ].map(code => ({ filename: command, code, errors: [error] })),
    {
      filename: command,
      code: 'function* run() { yield* Effect.option(load) }',
      errors: [error],
    },
    {
      filename: command,
      code: 'function* run() { yield* load.pipe(Effect.exit) }',
      errors: [error],
    },
    {
      filename: command,
      code: 'const value = load.pipe(Effect.catch(() => Effect.gen(function* () {})))',
      errors: [error],
    },
    {
      filename: command,
      code: 'const value = load.pipe(Effect.catch(() => Effect.sync(() => null)))',
      errors: [error],
    },
    { filename: command, code: 'const value = load.pipe(Effect.ignore)', errors: [error] },
    {
      filename: file('runtime/jobs/JobQueue.ts'),
      code: 'const value = load.pipe(Effect.orElseSucceed(() => 0))',
      errors: [error],
    },
    {
      filename: command,
      code: 'const value = load.pipe(Effect.catch(() => Effect.void))',
      errors: [error],
    },
    {
      filename: command,
      code: 'const value = Effect.catchCause(load, () => Effect.succeed(0))',
      errors: [error],
    },
    {
      filename: command,
      code: 'const value = load.pipe(Effect.catch(() => { return Effect.succeedNone }))',
      errors: [error],
    },
    {
      filename: file('database/Transaction.ts'),
      code: 'const value = load.pipe(Effect.catch(Effect.succeed))',
      errors: [error],
    },
    {
      filename: command,
      code: "const value = load.pipe(Effect.catch(() => Effect.void.pipe(Effect.withSpan('load'))))",
      errors: [error],
    },
    {
      filename: command,
      code: 'const value = load.pipe(Effect.catchDefect(() => Effect.void))',
      errors: [error],
    },
    {
      filename: command,
      code: 'const value = load.pipe(Effect.match({ onFailure: () => false, onSuccess: () => true }))',
      errors: [error],
    },
    {
      filename: command,
      code: 'const value = Effect.matchEffect(load, { onFailure: () => Effect.void, onSuccess: save })',
      errors: [error],
    },
    {
      filename: command,
      code: "import { ignore } from 'effect/Effect'; const value = load.pipe(ignore)",
      errors: [error],
    },
    {
      filename: command,
      code: "import { catchCause as recover, succeed } from 'effect/Effect'; const value = recover(load, () => succeed(0))",
      errors: [error],
    },
    {
      filename: command,
      code: "import * as E from 'effect/Effect'; const value = load.pipe(E.ignore)",
      errors: [error],
    },
  ],
})
