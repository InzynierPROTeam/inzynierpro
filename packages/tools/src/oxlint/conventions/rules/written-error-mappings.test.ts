import { RuleTester } from 'oxlint/plugins-dev'

import { legacyModules } from '../../architecture-policy.ts'
import { writtenErrorMappingsRule } from './written-error-mappings.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const [legacy = ''] = legacyModules

const modules = '/repo/packages/backend/src/modules'
const handlers = `${modules}/gamification/http/RankingHandlers.ts`
const shared = 'Effect.catchTags(rankingErrors)'
const errors = [{ messageId: 'shared' }]

tester.run('conventions/written-error-mappings', writtenErrorMappingsRule, {
  valid: [
    { filename: handlers, code: 'Effect.catchTags({ RankingMissing: rankingNotFound })' },
    { filename: handlers, code: 'Effect.catchTags(ranking, { RankingMissing: rankingNotFound })' },
    { filename: `${modules}/gamification/application/AwardCommand.ts`, code: shared },
    { filename: `${modules}/${legacy}/http/RankingHandlers.ts`, code: shared },
  ],
  invalid: [
    { filename: handlers, code: shared, errors },
    { filename: handlers, code: 'Effect.catchTags({ ...rankingErrors })', errors },
  ],
})
