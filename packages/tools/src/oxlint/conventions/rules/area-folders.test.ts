import type { Rule } from '@oxlint/plugins'
import { RuleTester } from 'oxlint/plugins-dev'

import { backendBoundariesRule } from './backend-boundaries.ts'
import { backendImportPathsRule } from './backend-import-paths.ts'
import { backendImportsRule } from './backend-imports.ts'
import { clockBoundariesRule } from './clock-boundaries.ts'
import { domainIdentifiersRule } from './domain-identifiers.ts'
import { effectLayersRule } from './effect-layers.ts'
import { errorDeclarationsRule } from './error-declarations.ts'
import { flatSqlSelectsRule } from './flat-sql-selects.ts'
import { lockingStatementsRule } from './locking-statements.ts'
import { namespaceImportsRule } from './namespace-imports.ts'
import { noDefectsInCoreRule } from './no-defects-in-core.ts'
import { noPromisesInCoreRule } from './no-promises-in-core.ts'
import { operationNamesRule } from './operation-names.ts'
import { paginatedQueriesRule } from './paginated-queries.ts'
import { persistenceAdaptersRule } from './persistence-adapters.ts'
import { portAccessRule } from './port-access.ts'
import { publicExportsRule } from './public-exports.ts'
import { pureDomainRule } from './pure-domain.ts'
import { queriesReadOnlyRule } from './queries-read-only.ts'
import { scratchBackend } from './scratch-backend.ts'
import { statementWritesRule } from './statement-writes.ts'
import { createTableOwnershipRule } from './table-ownership.ts'
import { tracedBackendOperationsRule } from './traced-backend-operations.ts'
import { typedSqlRule } from './typed-sql.ts'
import { unitTestBoundariesRule } from './unit-test-boundaries.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })

const module = '/repo/packages/backend/src/modules/gamification'
const domain = `${module}/domain/streak`
const persistence = `${module}/infrastructure/persistence/streak`
const statements = `${persistence}/StreakStatements.ts`
const reader = `${persistence}/SqlStreakReader.ts`
const decider = `${domain}/StreakDecider.ts`

const source = scratchBackend({
  'modules/gamification/infrastructure/persistence/streak/StreakWriteStatements.ts':
    'export const remove = sql => sql`DELETE FROM streaks`',
})

const violation = (
  name: string,
  rule: Rule,
  filename: string,
  code: string,
  messageId: string,
  output: string | null = null,
) => {
  tester.run(`${name} in an area folder`, rule, {
    valid: [],
    invalid: [{ filename, code, errors: [{ messageId }], output }],
  })
}

violation(
  'conventions/pure-domain',
  pureDomainRule,
  `${domain}/StreakPolicy.ts`,
  "import { DateTime } from 'effect'; const now = DateTime.nowUnsafe()",
  'impure',
)

violation(
  'conventions/no-promises-in-core',
  noPromisesInCoreRule,
  `${domain}/StreakPolicy.ts`,
  'const load = async () => 1',
  'promise',
)

violation(
  'conventions/no-defects-in-core',
  noDefectsInCoreRule,
  `${domain}/StreakPolicy.ts`,
  'const failed = Effect.die(error)',
  'defect',
)

violation(
  'conventions/domain-identifiers',
  domainIdentifiersRule,
  `${domain}/Streak.ts`,
  'type Streak = { readonly userId: string }',
  'branded',
)

violation(
  'conventions/error-declarations',
  errorDeclarationsRule,
  `${domain}/StreakErrors.ts`,
  "const failed = Effect.fail('refused')",
  'generic',
)

violation(
  'conventions/operation-names on a Decider',
  operationNamesRule,
  decider,
  'export const decide = () => []',
  'missing',
)

violation(
  'conventions/traced-backend-operations on a Decider',
  tracedBackendOperationsRule,
  decider,
  "export const decide = Effect.fn('Gamification.Other.decide')(function* () {})",
  'misnamed',
)

violation(
  'conventions/traced-backend-operations on an adapter',
  tracedBackendOperationsRule,
  reader,
  'StreakReader.of({ find: query })',
  'untraced',
)

violation(
  'conventions/effect-layers',
  effectLayersRule,
  `${domain}/Streak.ts`,
  'export const StreakLive = make',
  'live',
)

violation(
  'conventions/backend-imports from domain/ to application/',
  backendImportsRule,
  `${domain}/Streak.ts`,
  "import { execute } from '../../application/AwardCommand.js'",
  'layer',
)

violation(
  'conventions/backend-imports from domain/ to runtime/',
  backendImportsRule,
  `${domain}/Streak.ts`,
  "import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'",
  'layer',
)

violation(
  'conventions/backend-imports from persistence/ to application/',
  backendImportsRule,
  reader,
  "import { execute } from '../../../application/AwardCommand.js'",
  'layer',
)

violation(
  'conventions/backend-import-paths',
  backendImportPathsRule,
  reader,
  "import { Streak } from '~backend/modules/gamification/domain/streak/Streak.js'",
  'relative',
  "import { Streak } from '../../../domain/streak/Streak.js'",
)

violation(
  'conventions/backend-boundaries',
  backendBoundariesRule,
  `${domain}/StreakPolicy.ts`,
  'const rows = sql`SELECT 1`',
  'sql',
)

violation(
  'conventions/clock-boundaries',
  clockBoundariesRule,
  statements,
  'const now = DateTime.now',
  'clock',
)

violation(
  'conventions/persistence-adapters',
  persistenceAdaptersRule,
  reader,
  "import { decide } from '../../../domain/streak/StreakDecider.js'",
  'behaviour',
)

violation(
  'conventions/statement-writes',
  statementWritesRule,
  statements,
  "const make = sql => ({ end: SqlSchema.void({ execute: () => sql`UPDATE ${streaks} SET state = 'ended'` }) })",
  'literal',
)

violation(
  'conventions/typed-sql',
  typedSqlRule,
  reader,
  'const find = SqlSchema.findOneOption({ Request: Id, Result: row.Result, execute: id => sql`SELECT 1` })',
  'outsideStatements',
)

violation(
  'conventions/paginated-queries',
  paginatedQueriesRule,
  statements,
  'const rows = sql`SELECT id FROM streaks OFFSET ${offset}`',
  'offset',
)

violation(
  'conventions/flat-sql-selects',
  flatSqlSelectsRule,
  statements,
  'const rows = sql`SELECT jsonb_agg(id) FROM streaks`',
  'nested',
)

violation(
  'conventions/locking-statements',
  lockingStatementsRule,
  statements,
  'const statements = { find: SqlSchema.void({ execute: () => sql`SELECT 1 FOR UPDATE` }) }',
  'name',
)

violation(
  'conventions/table-ownership',
  createTableOwnershipRule([], []),
  statements,
  "import { users } from '~backend/database/tables/identity.js'",
  'owner',
)

violation(
  'conventions/queries-read-only',
  queriesReadOnlyRule,
  source('modules/gamification/infrastructure/persistence/streak/SqlStreakReader.ts'),
  "import { remove } from './StreakWriteStatements.js'",
  'reader',
)

violation(
  'conventions/unit-test-boundaries',
  unitTestBoundariesRule,
  `${domain}/Streak.test.ts`,
  "import { layer } from '../../infrastructure/persistence/streak/SqlStreakReader.js'",
  'infrastructure',
)

violation(
  'conventions/namespace-imports',
  namespaceImportsRule,
  `${module}/application/streak/AwardCommand.ts`,
  "import { decide } from '../../domain/streak/StreakDecider.js'",
  'namespace',
  "import * as StreakDecider from '../../domain/streak/StreakDecider.js'",
)

violation(
  'conventions/public-exports',
  publicExportsRule,
  `${module}/public.ts`,
  "export { layer } from './infrastructure/persistence/streak/SqlStreakReader.js'",
  'private',
)

violation(
  'conventions/port-access',
  portAccessRule,
  `${module}/application/streak/AwardCommand.ts`,
  "import { StreakRepository } from '~backend/modules/gamification/application/ports/StreakRepository.js'\nexport const taken = StreakRepository",
  'alias',
)
