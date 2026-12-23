import { RuleTester } from 'oxlint/plugins-dev'

import { legacyModules } from '../../architecture-policy.ts'
import { namespaceImportsRule } from './namespace-imports.ts'
import { scratchBackend } from './scratch-backend.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const [legacy = ''] = legacyModules

const module = '/repo/packages/backend/src/modules/gamification'
const filename = `${module}/application/AwardAnswerCommand.ts`
const namespace = { messageId: 'namespace' }
const named = { messageId: 'named' }

const source = scratchBackend({
  'modules/gamification/domain/Streak.ts': 'export const Streak = Schema.Struct({})',
  'modules/gamification/application/XpService.ts': 'export class XpService {}',
  'runtime/http/Boundary.ts': 'export class Boundary {}\nexport const layer = 1',
  'modules/gamification/domain/StreakRules.ts': 'export const extend = 1',
})

const scratched = source('modules/gamification/application/AwardAnswerCommand.ts')

const fixed = (code: string, output: string) => ({ filename, code, output, errors: [namespace] })

tester.run('conventions/namespace-imports', namespaceImportsRule, {
  valid: [
    { filename: scratched, code: "import * as StreakRules from '../domain/StreakRules.js'" },
    { filename: scratched, code: "import { Streak } from '../domain/Streak.js'" },
    { filename: scratched, code: "import type * as Streak from '../domain/Streak.js'" },
    { filename: scratched, code: "import * as Boundary from '../../../runtime/http/Boundary.js'" },
    { filename, code: "import * as StreakPolicy from '../domain/StreakPolicy.js'" },
    { filename, code: "import { StreakNotFound, Input } from '../domain/StreakPolicy.js'" },
    { filename, code: "import type { decide } from '../domain/StreakDecider.js'" },
    { filename, code: "import { type execute } from './PublishCommand.js'" },
    { filename, code: "import { XpRepository } from './ports/XpRepository.js'" },
    { filename, code: "import { StreakDay } from '../domain/Streak.js'" },
    { filename, code: "import { makeXpStatements } from './XpStatements.js'" },
    { filename, code: "import { execute } from '@inzpro/utils/PublishCommand'" },
    { filename, code: "import * as SqlXpReader from './SqlXpReader.js'" },
    {
      filename: `${module}/layers.ts`,
      code: "import * as QueueScheduler from './infrastructure/jobs/QueueScheduler.js'",
    },
    {
      filename,
      code: "import * as InMemoryXpRepository from '../testing/InMemoryXpRepository.js'",
    },
    {
      filename: `/repo/packages/backend/src/modules/${legacy}/application/a.command.ts`,
      code: "import { execute } from './PublishCommand.js'",
    },
  ],
  invalid: [
    {
      filename: scratched,
      code: "import * as Streak from '../domain/Streak.js'",
      errors: [named],
    },
    {
      filename: scratched,
      code: "import * as XpService from './XpService.js'",
      errors: [named],
    },
    fixed(
      "import { execute } from './PublishCommand.js'\nexecute(1)",
      "import * as PublishCommand from './PublishCommand.js'\nPublishCommand.execute(1)",
    ),
    fixed(
      "import { decide as choose, evolve, type State, Refused } from '../domain/StreakDecider.js'\nchoose(evolve)",
      "import * as StreakDecider from '../domain/StreakDecider.js'\nimport { type State, Refused } from '../domain/StreakDecider.js'\nStreakDecider.decide(StreakDecider.evolve)",
    ),
    fixed(
      "import { execute, type Input } from './PublishCommand.js'\nconst operations = { execute }",
      "import * as PublishCommand from './PublishCommand.js'\nimport type { Input } from './PublishCommand.js'\nconst operations = { execute: PublishCommand.execute }",
    ),
    fixed(
      "import * as Publish from '~backend/modules/sources/application/PublishCommand.js'\nPublish.execute(1)",
      "import * as PublishCommand from '~backend/modules/sources/application/PublishCommand.js'\nPublishCommand.execute(1)",
    ),
    fixed(
      "import * as PublishCommand from './PublishCommand.js'\nimport { execute } from './PublishCommand.js'\nexecute(1)",
      "import * as PublishCommand from './PublishCommand.js'\n\nPublishCommand.execute(1)",
    ),
    {
      filename: `${module}/layers.ts`,
      code: "import { layer } from './infrastructure/persistence/SqlXpReader.js'\nexport const adapters = layer",
      output:
        "import * as SqlXpReader from './infrastructure/persistence/SqlXpReader.js'\nexport const adapters = SqlXpReader.layer",
      errors: [namespace],
    },
    {
      filename,
      code: "import { execute } from './PublishCommand.js'\nconst PublishCommand = 1\nexecute(PublishCommand)",
      output: null,
      errors: [namespace],
    },
    {
      filename,
      code: "import { execute } from './PublishCommand.js'\nexport { execute }",
      output: null,
      errors: [namespace],
    },
    {
      filename: `${module}/layers.ts`,
      code: "import { layer } from './infrastructure/jobs/QueueScheduler.js'\nexport const adapters = layer",
      output:
        "import * as QueueScheduler from './infrastructure/jobs/QueueScheduler.js'\nexport const adapters = QueueScheduler.layer",
      errors: [namespace],
    },
    fixed(
      "import { active } from '../testing/StreakFixtures.js'\nactive()",
      "import * as StreakFixtures from '../testing/StreakFixtures.js'\nStreakFixtures.active()",
    ),
    {
      filename,
      code: "import * as XpRepository from './ports/XpRepository.js'",
      errors: [named],
    },
    {
      filename,
      code: "import * as StreakErrors from '../domain/StreakErrors.js'",
      errors: [named],
    },
  ],
})
