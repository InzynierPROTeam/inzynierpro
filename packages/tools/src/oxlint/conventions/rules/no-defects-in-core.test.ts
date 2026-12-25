import { RuleTester } from 'oxlint/plugins-dev'

import { noDefectsInCoreRule } from './no-defects-in-core.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'defect' }
const file = (path: string) => `/repo/packages/backend/src/modules/study/${path}`
const legacy = (path: string) => `/repo/packages/backend/src/modules/material-updates/${path}`

tester.run('conventions/no-defects-in-core', noDefectsInCoreRule, {
  valid: [
    {
      filename: file('application/EndSessionCommand.ts'),
      code: 'const run = Effect.gen(function* () { return yield* new StudySessionMissing() })',
    },
    {
      filename: legacy('infrastructure/study.repository.postgres.ts'),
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
    {
      filename: legacy('domain/PathRules.ts'),
      code: "const check = () => { throw new Error('legacy code keeps its throw') }",
    },
    {
      filename: file('testing/StudyFixtures.ts'),
      code: "const fail = () => { throw new Error('a fixture that cannot be built') }",
    },
  ],
  invalid: [
    {
      filename: file('infrastructure/SqlStudyRepository.ts'),
      code: 'const rows = stream.pipe(Stream.orDie)',
      errors: [error],
    },
    {
      filename: file('layers.ts'),
      code: 'const layer = adapters.pipe(Layer.orDie)',
      errors: [error],
    },
    {
      filename: file('layers.ts'),
      code: "import { orDie } from 'effect/Layer'",
      errors: [error],
    },
    {
      filename: file('infrastructure/SqlStudyRepository.ts'),
      code: 'const row = query.pipe(Effect.orDie)',
      errors: [error],
    },
    {
      filename: file('jobs/SweepHandler.ts'),
      code: "const fail = () => { throw new Error('sweep') }",
      errors: [error],
    },
    {
      filename: file('layers.ts'),
      code: 'const layer = build.pipe(Effect.orDie)',
      errors: [error],
    },
    {
      filename: file('application/StartSessionCommand.ts'),
      code: "import { die } from 'effect/Effect'; const failed = die(error)",
      errors: [error],
    },
    {
      filename: file('domain/StudySessionDecider.ts'),
      code: "const check = () => { throw new Error('finished') }",
      errors: [error],
    },
    {
      filename: file('application/ports/StudySessionReader.ts'),
      code: 'const failed = Effect.die(error)',
      errors: [error],
    },
    {
      filename: legacy('application/EndSessionCommand.ts'),
      code: 'const stored = record.pipe(Effect.orDie)',
      errors: [error],
    },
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
