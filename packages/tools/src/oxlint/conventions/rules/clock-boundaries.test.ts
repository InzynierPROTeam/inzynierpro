import { RuleTester } from 'oxlint/plugins-dev'

import { clockBoundariesRule } from './clock-boundaries.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const error = { messageId: 'clock' }
const file = (path: string) => `/repo/packages/backend/src/modules/study/${path}`
const statements = file('infrastructure/persistence/SessionStatements.ts')
const read = 'const now = DateTime.now'

tester.run('conventions/clock-boundaries', clockBoundariesRule, {
  valid: [
    { filename: file('application/StartSessionCommand.ts'), code: read },
    { filename: file('jobs/SweepHandler.ts'), code: read },
    { filename: file('infrastructure/integrations/HttpContentClient.ts'), code: read },
    { filename: statements, code: 'const later = DateTime.add(at, { minutes: 1 })' },
    { filename: statements, code: "import type { Clock } from 'effect/Clock'" },
    {
      filename: file('infrastructure/persistence/SessionStatements.integration.test.ts'),
      code: read,
    },
    {
      filename:
        '/repo/packages/backend/src/modules/material-updates/infrastructure/persistence/a.ts',
      code: read,
    },
  ],
  invalid: [
    { filename: statements, code: 'const late = DateTime.isPast(at)', errors: [error] },
    {
      filename: statements,
      code: "import { nowUnsafe } from 'effect/DateTime'",
      errors: [error],
    },
    { filename: statements, code: read, errors: [error] },
    { filename: file('application/ports/SessionReader.ts'), code: read, errors: [error] },
    {
      filename: file('http/SessionHandlers.ts'),
      code: 'const now = Clock.currentTimeMillis',
      errors: [error],
    },
    {
      filename: file('http/SharedResponseMapper.ts'),
      code: 'const now = DateTime.nowUnsafe()',
      errors: [error],
    },
    {
      filename: statements,
      code: "import { currentTimeMillis } from 'effect/Clock'",
      errors: [error],
    },
  ],
})
