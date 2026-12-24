import { RuleTester } from 'oxlint/plugins-dev'

import { legacyModules } from '../../architecture-policy.ts'
import { operationNamesRule } from './operation-names.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const [legacy = ''] = legacyModules

const module = '/repo/packages/backend/src/modules/gamification'
const command = `${module}/application/AwardAnswerCommand.ts`
const missing = { messageId: 'missing' }
const extra = { messageId: 'extra' }

tester.run('conventions/operation-names', operationNamesRule, {
  valid: [
    { filename: command, code: "export const execute = Effect.fn('a')(function* () {})" },
    {
      filename: command,
      code: 'export const Input = Schema.Struct({}); export type Result = number; export class Refused {}; export function execute() {}',
    },
    { filename: command, code: 'const run = () => 1; export { run as execute }' },
    { filename: command, code: "export const execute = 1; export type { value } from './a.js'" },
    {
      filename: `${module}/domain/StreakDecider.ts`,
      code: 'export const decide = () => []; export const evolve = () => 1; export const initialState = 1',
    },
    { filename: `${module}/domain/StreakPolicy.ts`, code: 'export const isAlive = () => true' },
    { filename: `${module}/jobs/RankingHandler.ts`, code: 'export const handle = () => 1' },
    { filename: `${module}/http/RankingHandlers.ts`, code: 'export const layer = 1' },
    {
      filename: `${module}/infrastructure/persistence/SqlStreakReader.ts`,
      code: 'export const layer = 1',
    },
    {
      filename: `${module}/infrastructure/persistence/StreakStatements.ts`,
      code: 'export const makeStreakStatements = () => 1',
    },
    { filename: `${module}/application/LearningRewards.ts`, code: 'export const award = 1' },
    {
      filename: `${module}/application/AwardAnswerCommand.test.ts`,
      code: 'export const value = 1',
    },
    { filename: `${module}/testing/SqlStreakReader.ts`, code: 'export const value = 1' },
    {
      filename: `/repo/packages/backend/src/modules/${legacy}/application/AwardCommand.ts`,
      code: 'export const award = 1',
    },
  ],
  invalid: [
    {
      filename: command,
      code: "export const execute = Effect.fn('a')(function* (userId, pathId) {})",
      errors: [{ messageId: 'parameters' }],
    },
    {
      filename: command,
      code: 'export function execute(key, position) {}',
      errors: [{ messageId: 'parameters' }],
    },
    { filename: command, code: 'export const awardAnswer = () => 1', errors: [extra, missing] },
    {
      filename: command,
      code: 'export const execute = () => 1; export const helper = () => 1',
      errors: [extra],
    },
    {
      filename: command,
      code: 'export const execute = () => 1; export function helper() {}',
      errors: [extra],
    },
    { filename: command, code: 'export const Input = 1', errors: [missing] },
    {
      filename: `${module}/application/RankingQuery.ts`,
      code: 'export const run = () => 1',
      errors: [extra, missing],
    },
    {
      filename: '/repo/packages/backend/src/workflows/path-reset/application/ResetWorkflow.ts',
      code: 'const value = 1',
      errors: [missing],
    },
    {
      filename: `${module}/domain/StreakDecider.ts`,
      code: 'export const decide = () => []',
      errors: [missing],
    },
    {
      filename: `${module}/jobs/RankingHandler.ts`,
      code: 'export const run = () => 1',
      errors: [extra, missing],
    },
    {
      filename: `${module}/http/RankingHandlers.ts`,
      code: 'export const handlers = 1',
      errors: [extra, missing],
    },
    {
      filename: `${module}/infrastructure/persistence/SqlStreakReader.ts`,
      code: 'export const streakReaderLayer = 1',
      errors: [extra, missing],
    },
  ],
})
