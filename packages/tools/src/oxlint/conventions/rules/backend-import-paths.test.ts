import { RuleTester } from 'oxlint/plugins-dev'

import { backendImportPathsRule } from './backend-import-paths.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })

const source = '/repo/packages/backend/src'
const filename = `${source}/modules/gamification/application/AwardCommand.ts`
const from = (specifier: string) => `import { value } from '${specifier}'`

const fixed = (file: string, specifier: string, expected: string, messageId: string) => ({
  filename: file,
  code: from(specifier),
  output: from(expected),
  errors: [{ messageId }],
})

tester.run('conventions/backend-import-paths', backendImportPathsRule, {
  valid: [
    { filename, code: from('./ports/XpRepository.js') },
    { filename, code: from('../domain/Streak.js') },
    { filename, code: from('~backend/modules/identity/public.js') },
    { filename, code: from('~backend/runtime/database/Transaction.js') },
    { filename, code: from('effect') },
    { filename: `${source}/runtime/http/Boundary.ts`, code: from('../jobs/JobQueue.js') },
    {
      filename: `${source}/runtime/http/Boundary.ts`,
      code: from('~backend/runtime/database/Transaction.js'),
    },
  ],
  invalid: [
    fixed(
      filename,
      '~backend/modules/gamification/domain/Streak.js',
      '../domain/Streak.js',
      'relative',
    ),
    fixed(
      filename,
      '~backend/modules/gamification/application/ports/XpRepository.js',
      './ports/XpRepository.js',
      'relative',
    ),
    fixed(filename, '../../identity/public.js', '~backend/modules/identity/public.js', 'alias'),
    fixed(
      filename,
      '../../../runtime/database/Transaction.js',
      '~backend/runtime/database/Transaction.js',
      'alias',
    ),
    fixed(
      `${source}/layers.ts`,
      './modules/gamification/layers.js',
      '~backend/modules/gamification/layers.js',
      'alias',
    ),
  ],
})
