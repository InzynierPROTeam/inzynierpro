import { RuleTester } from 'oxlint/plugins-dev'

import { backendFileRolesRule } from './backend-file-roles.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const code = 'export const value = 1'

const accepted = [
  'packages/backend/src/http.ts',
  'packages/backend/src/layers.ts',
  'packages/backend/src/layers.test.ts',
  'packages/backend/src/modules/gamification/public.ts',
  'packages/backend/src/modules/gamification/layers.ts',
  'packages/backend/src/modules/gamification/domain/Streak.ts',
  'packages/backend/src/modules/gamification/domain/Streak.test.ts',
  'packages/backend/src/modules/gamification/domain/badge-award/Badge.ts',
  'packages/backend/src/modules/gamification/domain/badge-award/Badge.test.ts',
  'packages/backend/src/modules/gamification/application/LearningRewards.ts',
  'packages/backend/src/modules/gamification/application/award-answer/AwardAnswerCommand.ts',
  'packages/backend/src/modules/gamification/application/award-answer/AwardAnswerCommand.integration.test.ts',
  'packages/backend/src/modules/gamification/application/ports/XpLedgerRepository.ts',
  'packages/backend/src/modules/gamification/application/ports/StreakStorageErrors.ts',
  'packages/backend/src/modules/gamification/application/ports/CalendarClient.ts',
  'packages/backend/src/modules/gamification/infrastructure/integrations/HttpCalendarClient.ts',
  'packages/backend/src/modules/gamification/infrastructure/persistence/SqlXpLedgerRepository.ts',
  'packages/backend/src/modules/gamification/infrastructure/persistence/XpLedgerStatements.ts',
  'packages/backend/src/modules/gamification/infrastructure/persistence/ledger/SqlXpLedgerRepository.integration.test.ts',
  'packages/backend/src/modules/gamification/infrastructure/persistence/ledger/XpLedgerStatements.ts',
  'packages/backend/src/modules/gamification/infrastructure/jobs/QueueRankingScheduler.ts',
  'packages/backend/src/modules/gamification/http/RankingHandlers.ts',
  'packages/backend/src/modules/gamification/http/RankingResponseMapper.ts',
  'packages/backend/src/modules/gamification/http/SharedResponseMapper.ts',
  'packages/backend/src/modules/gamification/jobs/RankingHandler.ts',
  'packages/backend/src/modules/gamification/testing/StreakFixtures.ts',
  'packages/backend/src/modules/gamification/testing/StreakLifecycle.integration.test.ts',
  'packages/backend/src/workflows/path-reset/application/ResetPath.ts',
  'packages/backend/src/runtime/database/Transaction.ts',
  'packages/backend/src/database/tables/learning-content.ts',
  'packages/backend/src/database/migrations/0009_gamification.ts',
  'packages/backend/src/database/migrations/index.ts',
  'packages/backend/src/runtime/InfrastructureError.ts',
  'packages/backend/src/runtime/jobs/JobQueue.ts',
  'packages/backend/src/seed/main.ts',
  'packages/backend/src/seed/assets/fonts/Font.woff2',
  'packages/backend/src/testing/SharedApi.ts',
  'packages/backend/src/testing/e2e/server.ts',
  'packages/backend/src/testing/fixtures/eli/1994-414.json',
  'apps/worker/src/main.ts',
  'apps/worker/src/status.ts',
  'apps/worker/src/main.test.ts',

  'apps/platform/src/features/study/utils.ts',
  'packages/utils/src/date.ts',
]

const misnamed = [
  'packages/backend/src/index.ts',
  'packages/backend/src/modules/gamification/index.ts',
  'packages/backend/src/modules/gamification/responses.ts',
  'packages/backend/src/modules/gamification/domain/streak.ts',
  'packages/backend/src/modules/gamification/domain/streak.model.ts',
  'packages/backend/src/modules/gamification/domain/StreakRepository.ts',
  'packages/backend/src/modules/gamification/domain/Streak.spec.ts',
  'packages/backend/src/modules/gamification/domain/badge-award/StreakRepository.ts',
  'packages/backend/src/modules/gamification/domain/badge-award/SqlStreakReader.ts',
  'packages/backend/src/modules/gamification/application/SqlStreakReader.ts',
  'packages/backend/src/modules/gamification/application/StreakReader.ts',
  'packages/backend/src/modules/gamification/application/RankingHandlers.ts',
  'packages/backend/src/modules/gamification/application/CalendarClient.ts',
  'packages/backend/src/modules/gamification/application/ports/StreakService.ts',
  'packages/backend/src/modules/gamification/infrastructure/persistence/StreakReader.ts',
  'packages/backend/src/modules/gamification/infrastructure/persistence/SqlStreak.ts',
  'packages/backend/src/modules/gamification/infrastructure/persistence/ledger/StreakReader.ts',
  'packages/backend/src/modules/gamification/http/handlers.ts',
  'packages/backend/src/modules/gamification/http/Rankings.ts',
  'packages/backend/src/modules/gamification/jobs/RankingJob.ts',
  'packages/backend/src/database/tables/Gamification.ts',
  'packages/backend/src/database/migrations/gamification.ts',
  'packages/backend/src/testing/shared-api.ts',
  'apps/worker/src/index.ts',
]

const unknownFolders = [
  'packages/backend/src/lib/Clock.ts',
  'packages/backend/src/modules/gamification/services/Streak.ts',
  'packages/backend/src/modules/gamification/Streak/Streak.ts',
  'packages/backend/src/modules/gamification/infrastructure/SqlStreakReader.ts',
  'packages/backend/src/modules/gamification/infrastructure/cache/RankingCache.ts',
  'packages/backend/src/modules/gamification/data/streaks.json',
  'packages/backend/src/modules/gamification/domain/badge-award/first/Badge.ts',
  'packages/backend/src/modules/gamification/domain/BadgeAward/Badge.ts',
  'packages/backend/src/modules/gamification/infrastructure/persistence/ledger/entries/XpStatements.ts',
  'packages/backend/src/runtime/cache/Cache.ts',
  'packages/backend/src/database/sql/Query.ts',
  'packages/backend/src/database/Transaction.ts',
  'apps/worker/src/jobs/Handler.ts',
]

tester.run('conventions/backend-file-roles', backendFileRolesRule, {
  valid: accepted.map(path => ({ code, filename: `/repo/${path}` })),
  invalid: [
    ...misnamed.map(path => ({
      code,
      filename: `/repo/${path}`,
      errors: [{ messageId: 'name' }],
    })),
    ...unknownFolders.map(path => ({
      code,
      filename: `/repo/${path}`,
      errors: [{ messageId: 'folder' }],
    })),
  ],
})
