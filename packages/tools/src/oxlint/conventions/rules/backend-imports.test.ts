import { RuleTester } from 'oxlint/plugins-dev'

import { legacyModules } from '../../architecture-policy.ts'
import { backendImportsRule } from './backend-imports.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const [legacy = ''] = legacyModules

const module = '/repo/packages/backend/src/modules/gamification'
const workflow = '/repo/packages/backend/src/workflows/editorial-publishing'
const source = '/repo/packages/backend/src'

const from = (filename: string, specifier: string) => ({
  filename,
  code: `import { value } from '${specifier}'`,
})

const failing = (filename: string, specifier: string, messageId: string) => ({
  ...from(filename, specifier),
  errors: [{ messageId }],
})

tester.run('conventions/backend-imports layers', backendImportsRule, {
  valid: [
    from(`${module}/domain/Streak.ts`, './StreakDay.js'),
    from(`${module}/domain/Streak.ts`, '@inzpro/domain/common/date-time'),
    from(`${module}/domain/Streak.ts`, 'effect'),
    from(`${module}/application/ports/StreakRepository.ts`, '../../domain/Streak.js'),
    from(`${module}/application/AwardCommand.ts`, './ports/StreakRepository.js'),
    from(`${module}/application/AwardCommand.ts`, '~backend/database/Transaction.js'),
    from(
      `${module}/infrastructure/persistence/StreakStatements.ts`,
      '~backend/database/tables/gamification.js',
    ),
    from(`${module}/infrastructure/persistence/SqlStreakReader.ts`, 'effect/sql/SqlClient'),
    from(`${module}/infrastructure/integrations/Client.ts`, 'effect/http'),
    from(`${module}/http/RankingHandlers.ts`, '@inzpro/api-contracts'),
    from(`${module}/http/RankingHandlers.ts`, 'effect/http-api'),
    from(`${module}/jobs/RankingHandler.ts`, '../application/AwardCommand.js'),
    from(`${module}/jobs/RankingHandler.ts`, 'effect/persistence'),
    from(`${module}/jobs/RankingHandler.ts`, '~backend/runtime/jobs/JobQueue.js'),
    from(`${module}/http/RankingHandlers.ts`, '~backend/runtime/http/RateLimit.js'),
    from(`${module}/http/RankingHandlers.ts`, '~backend/database/CursorPagination.js'),
    from(`${module}/http/RankingHandlers.ts`, '~backend/database/OffsetPagination.js'),
    from(`${module}/http/RankingHandlers.ts`, '../application/ports/StreakReader.js'),
    from(`${module}/application/ports/StreakReader.ts`, '~backend/database/CursorPagination.js'),
    from(`${module}/application/ports/StreakReader.ts`, '~backend/runtime/InfrastructureError.js'),
    from(`${module}/application/StreakQuery.ts`, '~backend/database/OffsetPagination.js'),
    from(
      `${module}/infrastructure/persistence/SqlStreakReader.ts`,
      '~backend/database/CursorPagination.js',
    ),
    from(`${module}/infrastructure/jobs/RankingQueue.ts`, '~backend/runtime/jobs/JobQueue.js'),
    from(`${module}/layers.ts`, './infrastructure/persistence/SqlStreakReader.js'),
    from(`${module}/http/SharedResponseMapper.ts`, '../domain/Streak.js'),
    from(`${module}/http/SharedResponseMapper.ts`, '@inzpro/api-contracts'),
    from(
      `${module}/http/SharedResponseMapper.ts`,
      '~backend/runtime/storage/ContentAssetService.js',
    ),
    from(`${module}/http/RankingHandlers.ts`, './SharedResponseMapper.js'),
    from(`${source}/modules/${legacy}/http/SharedResponseMapper.ts`, '../domain/old.model.js'),
    from(`${module}/application/AwardCommand.test.ts`, '../testing/InMemoryStreakRepository.js'),
    from(`${module}/testing/StreakFixtures.ts`, '../infrastructure/persistence/SqlStreakReader.js'),
    from(`${module}/testing/StreakFixtures.ts`, 'effect/sql'),
    from('/repo/apps/api/src/modules/material-updates/domain/goal.model.ts', 'effect/sql'),
    from(
      `${source}/modules/${legacy}/domain/old.model.ts`,
      '../infrastructure/old.reader.postgres.js',
    ),
  ],
  invalid: [
    {
      filename: `${module}/http/RankingHandlers.ts`,
      code: "import repo = require('../infrastructure/persistence/SqlXpRepository.js')",
      errors: [{ messageId: 'layer' }],
    },
    {
      filename: `${module}/domain/Streak.ts`,
      code: 'const command = import(`../application/AwardCommand.js`)',
      errors: [{ messageId: 'layer' }],
    },
    {
      filename: `${module}/application/AwardCommand.ts`,
      code: 'const other = import(`~backend/modules/${name}/application/SaveCommand.js`)',
      errors: [{ messageId: 'computed' }],
    },
    {
      filename: `${source}/runtime/storage/FileStorage.ts`,
      code: 'const other = import(path)',
      errors: [{ messageId: 'computed' }],
    },
    failing(`${module}/domain/Streak.ts`, '../application/AwardCommand.js', 'layer'),
    failing(`${module}/domain/Streak.ts`, '~backend/database/Transaction.js', 'layer'),
    failing(`${module}/domain/Streak.ts`, '~backend/runtime/InfrastructureError.js', 'layer'),
    failing(`${module}/domain/Streak.ts`, 'effect/sql', 'library'),
    failing(`${module}/application/AwardCommand.ts`, 'redis', 'library'),
    failing(`${module}/application/AwardCommand.ts`, '~backend/runtime/jobs/JobQueue.js', 'layer'),
    failing(`${module}/application/AwardCommand.ts`, '~backend/database/Migrator.js', 'layer'),
    failing(`${module}/application/AwardCommand.ts`, '~backend/database/Table.js', 'layer'),
    failing(
      `${module}/application/AwardCommand.ts`,
      '~backend/runtime/storage/S3Storage.js',
      'layer',
    ),
    failing(
      `${module}/application/ports/StreakRepository.ts`,
      '~backend/database/Transaction.js',
      'layer',
    ),
    failing(`${module}/http/RankingHandlers.ts`, '~backend/database/Transaction.js', 'layer'),
    failing(`${module}/http/RankingHandlers.ts`, '~backend/runtime/jobs/JobQueue.js', 'layer'),
    failing(`${module}/jobs/RankingHandler.ts`, '~backend/runtime/http/RateLimit.js', 'layer'),
    failing(
      `${module}/infrastructure/jobs/RankingQueue.ts`,
      '~backend/database/Transaction.js',
      'layer',
    ),
    failing(`${module}/domain/Streak.ts`, '@inzpro/api-contracts', 'library'),
    failing(`${module}/domain/Streak.ts`, 'node:path', 'library'),
    failing(`${module}/application/ports/StreakRepository.ts`, '../AwardCommand.js', 'layer'),
    failing(
      `${module}/application/AwardCommand.ts`,
      '../infrastructure/persistence/SqlStreakReader.js',
      'layer',
    ),
    failing(`${module}/application/AwardCommand.ts`, '../http/RankingHandlers.js', 'layer'),
    failing(`${module}/application/AwardCommand.ts`, '../public.js', 'layer'),
    failing(`${module}/application/AwardCommand.ts`, '../http/SharedResponseMapper.js', 'layer'),
    failing(`${module}/jobs/RankingHandler.ts`, '../http/SharedResponseMapper.js', 'layer'),
    failing(`${module}/layers.ts`, './testing/StreakFixtures.js', 'testOnly'),
    failing(`${module}/http/SharedResponseMapper.ts`, '../application/AwardCommand.js', 'layer'),
    failing(`${module}/http/SharedResponseMapper.ts`, './RankingResponseMapper.js', 'layer'),
    failing(`${module}/http/SharedResponseMapper.ts`, 'effect/sql', 'library'),
    failing(`${module}/http/SharedResponseMapper.ts`, 'effect/http', 'library'),
    failing(
      `${module}/http/SharedResponseMapper.ts`,
      '~backend/runtime/http/RateLimit.js',
      'layer',
    ),
    failing(
      `${source}/modules/${legacy}/http/SharedResponseMapper.ts`,
      '../application/old.command.js',
      'layer',
    ),
    failing(`${source}/modules/${legacy}/http/SharedResponseMapper.ts`, 'effect/sql', 'library'),
    failing(`${module}/application/AwardCommand.ts`, '~backend/layers.js', 'layer'),
    failing(
      `${module}/application/AwardCommand.ts`,
      '~backend/database/tables/gamification.js',
      'layer',
    ),
    failing(`${module}/application/AwardCommand.ts`, '@inzpro/db', 'library'),
    failing(`${module}/application/AwardCommand.ts`, '@inzpro/redis', 'library'),
    failing(
      `${module}/infrastructure/persistence/SqlStreakReader.ts`,
      '../../application/AwardCommand.js',
      'layer',
    ),
    failing(`${module}/infrastructure/email/Mailer.ts`, '@inzpro/api-contracts', 'library'),
    failing(
      `${module}/http/RankingHandlers.ts`,
      '../infrastructure/persistence/SqlStreakReader.js',
      'layer',
    ),
    failing(`${module}/http/RankingHandlers.ts`, 'effect/sql', 'library'),
    failing(`${module}/jobs/RankingHandler.ts`, '../http/RankingHandlers.js', 'layer'),
    failing(
      `${module}/http/RankingHandlers.ts`,
      '../application/ports/StreakRepository.js',
      'layer',
    ),
    failing(
      `${module}/jobs/RankingHandler.ts`,
      '../application/ports/StreakRepository.js',
      'layer',
    ),
    failing(
      `${module}/http/RankingHandlers.ts`,
      '../application/ports/StreakScheduler.js',
      'layer',
    ),
    failing(`${module}/http/RankingHandlers.ts`, '../application/ports/StreakQueue.js', 'layer'),
    failing(`${module}/jobs/RankingHandler.ts`, '../application/ports/StreakReader.js', 'layer'),
    failing(`${module}/http/RankingHandlers.ts`, '../application/ports/StreakErrors.js', 'layer'),
    failing(`${module}/jobs/RankingHandler.ts`, '@inzpro/api-contracts', 'library'),
    failing(`${module}/jobs/RankingHandler.ts`, 'effect/sql', 'library'),
    failing(`${module}/application/AwardCommand.ts`, 'effect/persistence', 'library'),
    failing(`${module}/application/AwardCommand.ts`, '../testing/StreakFixtures.js', 'testOnly'),
    failing(`${module}/layers.ts`, './testing/InMemoryStreakRepository.js', 'testOnly'),
    failing(`${module}/application/AwardCommand.ts`, '~backend/seed/Accounts.js', 'testOnly'),
    failing(`${module}/application/AwardCommand.ts`, './SeedStreakCommand.js', 'seedCommand'),
    failing(
      `${module}/http/RankingHandlers.ts`,
      '../application/SeedStreakCommand.js',
      'seedCommand',
    ),
    failing(`${module}/layers.ts`, './application/SeedStreakCommand.js', 'seedCommand'),
    failing(
      `${module}/application/AwardCommand.ts`,
      '~backend/modules/gamification/application/SeedXpCommand.js',
      'seedCommand',
    ),
    {
      filename: `${module}/domain/Streak.ts`,
      code: "import type { Command } from '../application/AwardCommand.js'",
      errors: [{ messageId: 'layer' }],
    },
    {
      filename: `${module}/domain/Streak.ts`,
      code: "type Command = import('../application/AwardCommand.js').Command",
      errors: [{ messageId: 'layer' }],
    },
    {
      filename: `${module}/domain/Streak.ts`,
      code: "export { value } from '../application/AwardCommand.js'",
      errors: [{ messageId: 'layer' }],
    },
    {
      filename: `${module}/domain/Streak.ts`,
      code: "const command = import('../application/AwardCommand.js')",
      errors: [{ messageId: 'layer' }],
    },
  ],
})

const named = (filename: string, name: string) => ({
  filename,
  code: `import { ${name} } from '~backend/modules/notifications/public.js'`,
})

tester.run('conventions/backend-imports modules', backendImportsRule, {
  valid: [
    named(`${module}/application/AwardCommand.ts`, 'NotificationAccess'),
    named(`${module}/application/AwardCommand.test.ts`, 'NotificationReader'),
    from(`${module}/application/AwardCommand.ts`, '~backend/modules/notifications/public.js'),
    from(
      `${module}/http/RankingHandlers.ts`,
      '~backend/modules/notifications/http/SharedResponseMapper.js',
    ),
    from(
      `${module}/http/RankingHandlers.ts`,
      '~backend/modules/notifications/http/SharedNotificationResponseMapper.js',
    ),
    from(
      `${module}/http/SharedResponseMapper.ts`,
      '~backend/modules/notifications/http/SharedResponseMapper.js',
    ),
    from(
      `${source}/modules/${legacy}/http/Mappers.ts`,
      '~backend/modules/gamification/http/SharedResponseMapper.js',
    ),
    from(`${module}/application/AwardCommand.ts`, '../../identity/public.js'),
    from(`${module}/domain/Streak.ts`, '~backend/modules/learning/public.js'),
    from(`${workflow}/application/PublishCommand.ts`, '~backend/modules/sources/public.js'),
    from(`${module}/application/A.integration.test.ts`, '~backend/modules/identity/layers.js'),
    from(
      `${module}/testing/StreakFixtures.ts`,
      '~backend/modules/identity/testing/IdentityFixtures.js',
    ),
    from(`${source}/layers.ts`, './modules/gamification/layers.js'),
    from(`${source}/layers.ts`, './workflows/path-reset/layers.js'),
    from(`${source}/seed/Catalogue.ts`, '~backend/modules/gamification/public.js'),
    from(
      `${source}/seed/Catalogue.ts`,
      '~backend/modules/gamification/application/SeedXpCommand.js',
    ),
    from(`${module}/testing/StreakFixtures.ts`, '../application/SeedStreakCommand.js'),
    from(
      `${source}/testing/SharedFixtures.ts`,
      '~backend/modules/gamification/infrastructure/persistence/SqlStreakReader.js',
    ),
    from(`${source}/runtime/http/Boundary.test.ts`, '~backend/modules/gamification/public.js'),
    from(`${source}/database/tables/gamification.ts`, '../../modules/gamification/domain/Xp.js'),
    from(
      `${source}/modules/${legacy}/application/a.command.ts`,
      '../../material-updates/domain/a.js',
    ),
    from(
      `${source}/modules/${legacy}/application/a.command.ts`,
      '~backend/modules/gamification/public.js',
    ),
    from(`${source}/database/tables/identity.ts`, '../../modules/identity/domain/User.js'),
    from(`${source}/layers.ts`, './modules/material-updates/infrastructure/SqlUserReader.js'),
    from(
      `${source}/seed/Catalogue.ts`,
      '~backend/modules/material-updates/infrastructure/SqlUserReader.js',
    ),
  ],
  invalid: [
    failing(
      `${module}/application/AwardCommand.ts`,
      '~backend/modules/notifications/http/SharedResponseMapper.js',
      'private',
    ),
    failing(
      `${module}/jobs/RankingHandler.ts`,
      '~backend/modules/notifications/http/SharedResponseMapper.js',
      'private',
    ),
    failing(
      `${module}/http/RankingHandlers.ts`,
      '~backend/modules/notifications/http/NotificationResponseMapper.js',
      'private',
    ),
    failing(
      `${module}/http/RankingHandlers.ts`,
      '~backend/modules/notifications/http/Errors.js',
      'private',
    ),
    failing(
      `${module}/http/RankingHandlers.ts`,
      '~backend/modules/sources/http/SharedResponseMapper.js',
      'dependency',
    ),
    failing(
      `${source}/modules/${legacy}/http/Mappers.ts`,
      '~backend/modules/gamification/http/RankingResponseMapper.js',
      'private',
    ),
    failing(
      `${module}/application/AwardCommand.ts`,
      '~backend/modules/notifications/application/NotificationDelivery.js',
      'private',
    ),
    failing(
      `${module}/application/AwardCommand.ts`,
      '~backend/modules/notifications/layers.js',
      'private',
    ),
    failing(
      `${module}/application/AwardCommand.test.ts`,
      '~backend/modules/identity/application/ports/AccountRepository.js',
      'private',
    ),
    failing(
      `${module}/application/AwardCommand.ts`,
      '~backend/modules/sources/public.js',
      'dependency',
    ),
    failing(
      `${module}/application/AwardCommand.ts`,
      '~backend/workflows/path-reset/public.js',
      'workflow',
    ),
    failing(
      `${workflow}/application/PublishCommand.ts`,
      '~backend/workflows/path-reset/public.js',
      'workflow',
    ),
    failing(
      `${workflow}/application/PublishCommand.ts`,
      '~backend/modules/mock-exams/public.js',
      'dependency',
    ),
    failing(
      `${source}/modules/${legacy}/application/a.command.ts`,
      '~backend/modules/gamification/application/LearningRewards.js',
      'private',
    ),
    failing(`${source}/database/Table.ts`, '../modules/gamification/public.js', 'shared'),
    failing(`${source}/runtime/jobs/JobQueue.ts`, '~backend/modules/identity/public.js', 'shared'),
    failing(
      `${source}/database/tables/gamification.ts`,
      '../../modules/sources/domain/Source.js',
      'shared',
    ),
    failing(
      `${source}/database/tables/identity.ts`,
      '../../modules/identity/application/UserReader.js',
      'shared',
    ),
    failing(`${source}/database/Table.ts`, '../modules/identity/domain/User.js', 'shared'),
    failing(`${source}/http.ts`, './modules/identity/layers.js', 'composition'),
    failing(`${source}/http.ts`, './modules/gamification/public.js', 'composition'),
    failing(
      `${source}/layers.ts`,
      './modules/gamification/infrastructure/persistence/SqlStreakReader.js',
      'private',
    ),
    failing(
      `${source}/seed/Catalogue.ts`,
      '~backend/modules/gamification/infrastructure/persistence/SqlStreakReader.js',
      'private',
    ),
    {
      ...named(`${module}/application/AwardCommand.ts`, 'NotificationReader'),
      errors: [{ messageId: 'storageAccess' }],
    },
    {
      ...named(`${module}/http/RankingHandlers.ts`, 'NotificationRepository'),
      errors: [{ messageId: 'storageAccess' }],
    },
    {
      filename: '/repo/packages/backend/src/modules/unlisted/domain/Value.ts',
      code: 'export const value = 1',
      errors: [{ messageId: 'undeclared' }],
    },
  ],
})
