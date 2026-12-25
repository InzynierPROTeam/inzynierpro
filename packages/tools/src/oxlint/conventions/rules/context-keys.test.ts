import { RuleTester } from 'oxlint/plugins-dev'

import { contextKeysRule } from './context-keys.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const file = (path: string) => `/repo/packages/backend/src/${path}`
const handlers = file('modules/study/http/StudyHandlers.ts')
const key = "'backend/study/StudyRepository'"

const declared = [
  `class StudyRepository extends Context.Service<StudyRepository, object>()(${key}) {}`,
  `import { Context } from 'effect'; export class StudyRepository extends Context.Service<StudyRepository, object>()(${key}) {}`,
  "const Token = Context.Reference<string>('backend/study/Token', { defaultValue: () => '' })",
  "import { Context } from 'effect'; const run = (context: Context.Context<never>) => Context.get(context, Token)",
]

const reaching: ReadonlyArray<readonly [string, string]> = [
  [`const repository = Context.Service<object>(${key})`, 'service'],
  [`const repository = Context.Service<object, object>(${key})`, 'service'],
  [`function* run() { yield* Context.Service<object>(${key}) }`, 'service'],
  [`const repository = Context.Service(name)`, 'service'],
  [`const Repository = class extends Context.Service<object, object>()(${key}) {}`, 'service'],
  [`const tag = Context.Service<object, object>(); const repository = tag(${key})`, 'service'],
  [
    `import { Context as C } from 'effect'; const repository = C.Service<object>(${key})`,
    'service',
  ],
  [
    `import { Context as C } from 'effect'; class Repository extends C.Service<object, object>()(${key}) {}`,
    'service',
  ],
  [`import * as C from 'effect/Context'; const repository = C.Service<object>(${key})`, 'service'],
  [`import * as E from 'effect'; const repository = E.Context.Service<object>(${key})`, 'service'],
  ["import { Service } from 'effect/Context'", 'service'],
  ["import { Reference } from 'effect/Context'", 'reference'],
  [`const make = Context.Service; const repository = make<object>(${key})`, 'service'],
  [`const { Service } = Context`, 'alias'],
  [`const Keys = Context; const repository = Keys.Service<object>(${key})`, 'alias'],
  [`const repository = Context['Service']<object>(${key})`, 'alias'],
  [`import * as E from 'effect'; const Keys = E.Context`, 'alias'],
  ['const token = Context.Reference<object>(name, { defaultValue: () => ({}) })', 'reference'],
]

tester.run('conventions/context-keys', contextKeysRule, {
  valid: [
    ...declared.map(code => ({ filename: handlers, code })),
    {
      filename: file('modules/study/http/StudyHandlers.test.ts'),
      code: `const repository = Context.Service<object>(${key})`,
    },
  ],
  invalid: reaching.map(([code, messageId]) => ({
    filename: handlers,
    code,
    errors: [{ messageId }],
  })),
})
