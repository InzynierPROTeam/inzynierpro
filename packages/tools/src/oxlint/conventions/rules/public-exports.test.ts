import { RuleTester } from 'oxlint/plugins-dev'

import { legacyModules, temporaryPublicPorts } from '../../architecture-policy.ts'
import { publicExportsRule } from './public-exports.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const [legacy = ''] = legacyModules

const temporaryExports = temporaryPublicPorts.map(({ port }) => {
  const [, module = '', ...inside] = port.split('/')
  const file = inside.join('/').replace(/\.ts$/, '.js')

  return {
    filename: `/repo/packages/backend/src/modules/${module}/public.ts`,
    code: `export { Port } from './${file}'`,
  }
})

const filename = '/repo/packages/backend/src/modules/gamification/public.ts'
const failing = (code: string, messageId: string) => ({ filename, code, errors: [{ messageId }] })

tester.run('conventions/public-exports', publicExportsRule, {
  valid: [
    ...temporaryExports,
    { filename, code: "export { LearningRewards } from './application/LearningRewards.js'" },
    { filename, code: "export type { Streak } from './domain/Streak.js'" },
    {
      filename: '/repo/packages/backend/src/modules/gamification/application/Rewards.ts',
      code: 'export const value = 1',
    },
    {
      filename: `/repo/packages/backend/src/modules/${legacy}/public.ts`,
      code: "export * from './infrastructure/old.reader.postgres.js'",
    },
  ],
  invalid: [
    {
      filename: `/repo/packages/backend/src/modules/${legacy}/public.ts`,
      code: "export { GoalRepository } from './application/GoalRepository.js'",
      errors: [{ messageId: 'private' }],
    },
    failing("export * from './domain/Streak.js'", 'wildcard'),
    failing("export * as Streak from './domain/Streak.js'", 'wildcard'),
    failing('export const value = 1', 'direct'),
    failing('export default 1', 'direct'),
    failing("import { Streak } from './domain/Streak.js'; export { Streak }", 'direct'),
    failing("export { UserId } from '@inzpro/domain'", 'foreign'),
    failing("export { Identity } from '../identity/public.js'", 'foreign'),
    failing("export { layer } from './infrastructure/persistence/SqlStreakReader.js'", 'private'),
    failing("export { RankingHandlers } from './http/RankingHandlers.js'", 'private'),
    failing("export { toRankingDto } from './http/SharedResponseMapper.js'", 'private'),
    failing("export { StreakFixtures } from './testing/StreakFixtures.js'", 'private'),
    failing(
      "export { StreakRepository } from './application/ports/StreakRepository.js'",
      'private',
    ),
    failing("export { RankingHandler } from './jobs/RankingHandler.js'", 'private'),
    failing("export { EliClient } from './application/ports/EliClient.js'", 'private'),
    failing("export { StreakErrors } from './application/ports/StreakErrors.js'", 'private'),
    failing("export { StreakReader } from './application/StreakReader.js'", 'private'),
    failing("export { XpStatements } from './application/Xp.js'", 'private'),
    failing("export type { SqlStreak as Streak } from './domain/Streak.js'", 'private'),
  ],
})
