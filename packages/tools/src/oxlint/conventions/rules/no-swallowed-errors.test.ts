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

tester.run('conventions/no-swallowed-errors', noSwallowedErrorsRule, {
  valid: [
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
      filename: file('modules/material-updates/application/Load.ts'),
      code: 'const value = load.pipe(Effect.ignore)',
    },
    {
      filename: file('modules/study/application/StartSessionCommand.test.ts'),
      code: 'const value = load.pipe(Effect.ignore)',
    },
  ],
  invalid: [
    ...dropping,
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
