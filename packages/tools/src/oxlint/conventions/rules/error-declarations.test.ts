import { RuleTester } from 'oxlint/plugins-dev'

import { errorDeclarationsRule } from './error-declarations.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const file = (path: string) => `/repo/packages/backend/src/modules/study/${path}`
const contract = '/repo/packages/api-contracts/src/modules/study/errors.ts'
const tagged = "class Ended extends Schema.TaggedError<Ended>()('Ended', {}) {}"

tester.run('conventions/error-declarations', errorDeclarationsRule, {
  valid: [
    { filename: file('domain/StudyErrors.ts'), code: tagged },
    { filename: file('domain/StudyErrors.test.ts'), code: 'class Boom extends Error {}' },
    { filename: file('testing/StudyFixtures.ts'), code: "const failure = new Error('refused')" },
    { filename: file('domain/StudyErrors.ts'), code: 'const failure = new StudyError()' },
    {
      filename: '/repo/packages/backend/src/modules/material-updates/domain/Errors.ts',
      code: "class Missing extends Data.TaggedError('Missing') {}",
    },
    {
      filename: contract,
      code: "class Ended extends Schema.TaggedError<Ended>()('Ended', { reason: Schema.String }) {}",
    },
  ],
  invalid: [
    ...[
      "Effect.fail('refused')",
      "Effect.fail('restart' as const)",
      'Effect.fail(`missing ${id}`)',
      "const r = 'x'; Effect.fail(r)",
    ].map(code => ({
      filename: file('application/StartSessionCommand.ts'),
      code,
      errors: [{ messageId: 'generic' }],
    })),
    {
      filename: file('infrastructure/HttpContentClient.ts'),
      code: "const failure = new Error('failed')",
      errors: [{ messageId: 'generic' }],
    },
    {
      filename: file('domain/StudySessionDecider.ts'),
      code: "const failure = TypeError('failed')",
      errors: [{ messageId: 'generic' }],
    },
    {
      filename: contract.replace('errors.ts', 'errors/sessions.ts'),
      code: "class Ended extends Schema.TaggedError<Ended>()('Ended', { cause: Schema.Unknown }) {}",
      errors: [{ messageId: 'cause' }],
    },
    {
      filename: file('domain/StudyErrors.ts'),
      code: "class Ended extends Data.TaggedError('Ended') {}",
      errors: [{ messageId: 'schema' }],
    },
    {
      filename: file('infrastructure/HttpContentClient.ts'),
      code: 'class Failed extends Error {}',
      errors: [{ messageId: 'schema' }],
    },
    {
      filename: contract,
      code: "class Ended extends Schema.TaggedError<Ended>()('Ended', { cause: Schema.Unknown }) {}",
      errors: [{ messageId: 'cause' }],
    },
  ],
})
