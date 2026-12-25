import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { RuleTester } from 'oxlint/plugins-dev'
import { afterAll } from 'vitest'

import { testPlacementRule } from './test-placement.ts'

const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'inzpro-placement-')))
const domain = join(scratch, 'packages/backend/src/modules/gamification/domain')

mkdirSync(domain, { recursive: true })

writeFileSync(join(domain, 'Streak.ts'), '')

afterAll(() => {
  rmSync(scratch, { recursive: true, force: true })
})

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const code = 'export const value = 1'

const testing = join(scratch, 'packages/backend/src/modules/gamification/testing')

const failing = (filename: string) => ({ code, filename, errors: [{ messageId: 'sibling' }] })

tester.run('conventions/test-placement', testPlacementRule, {
  valid: [
    { code, filename: join(domain, 'Streak.test.ts') },
    { code, filename: join(domain, 'Streak.integration.test.ts') },
    { code, filename: join(domain, 'Missing.ts') },
    { code, filename: join(testing, 'StreakLifecycle.integration.test.ts') },
    {
      code,
      filename: '/repo/packages/backend/src/modules/material-updates/http/Onboarding.test.ts',
    },
  ],
  invalid: [
    failing(join(domain, 'StreakRules.test.ts')),
    failing(join(domain, 'StreakLifecycle.integration.test.ts')),
  ],
})
