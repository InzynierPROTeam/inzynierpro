import { RuleTester } from 'oxlint/plugins-dev'

import { noModuleDefectsRule } from './no-module-defects.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'defect' }
const file = (path: string) => `/repo/packages/backend/src/modules/study/${path}`

tester.run('conventions/no-module-defects', noModuleDefectsRule, {
  valid: [
    {
      filename: file('application/EndSessionCommand.ts'),
      code: 'const run = Effect.gen(function* () { return yield* new StudySessionMissing() })',
    },
    {
      filename: file('infrastructure/SqlStudyRepository.ts'),
      code: 'const row = query.pipe(Effect.orDie)',
    },
    {
      filename: '/repo/packages/backend/src/runtime/http/RateLimit.ts',
      code: 'const failed = Effect.die(error)',
    },
    { filename: file('application/StartSessionCommand.ts'), code: 'const value = other.die()' },
    {
      filename: file('application/PathAccessPolicy.test.ts'),
      code: "const unused = () => Effect.die('not used by this test')",
    },
  ],
  invalid: [
    {
      filename: file('application/EndSessionCommand.ts'),
      code: "const missing = Effect.die('Session not found')",
      errors: [error],
    },
    {
      filename: file('application/SubmitAnswerCommand.ts'),
      code: 'const stored = record.pipe(Effect.orDie)',
      errors: [error],
    },
    {
      filename: file('http/Handlers.ts'),
      code: "const failed = Effect.dieMessage('unreachable')",
      errors: [error],
    },
    {
      filename: file('domain/StudySessionRules.ts'),
      code: 'const checked = check.pipe(Effect.orDieWith(toError))',
      errors: [error],
    },
  ],
})
