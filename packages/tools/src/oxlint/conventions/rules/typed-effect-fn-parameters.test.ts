import { RuleTester } from 'oxlint/plugins-dev'

import { typedEffectFnParametersRule } from './typed-effect-fn-parameters.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const reader = '/repo/apps/api/src/modules/study/infrastructure/study.reader.postgres.ts'

tester.run('conventions/typed-effect-fn-parameters', typedEffectFnParametersRule, {
  valid: [
    {
      filename: reader,
      code: "const part = { find: Effect.fn('Reader.find')(id => load(id)) } satisfies Part",
    },
    {
      filename: reader,
      code: "const live = Reader.of({ find: Effect.fn('Reader.find')(function* (id) {}) })",
    },
    { filename: reader, code: "const find: Find = Effect.fn('Reader.find')(id => load(id))" },
    { filename: reader, code: "const find = Effect.fn('find')((id: UserId) => load(id))" },
    { filename: reader, code: "const count = Effect.fn('count')(() => load())" },
  ],
  invalid: [
    {
      filename: reader,
      code: "const part = { find: Effect.fn('Reader.find')(id => load(id)) }",
      errors: [{ messageId: 'untyped' }],
    },
    {
      filename: reader,
      code: "const part = () => ({ find: Effect.fn('Reader.find')(function* (id) {}) })",
      errors: [{ messageId: 'untyped' }],
    },
    {
      filename: reader,
      code: 'const find = Effect.fnUntraced(function* (userId: UserId, pathId) {})',
      errors: [{ messageId: 'untyped' }],
    },
  ],
})
