import { databaseLayerFromConfig } from '@inzpro/db'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import { TransactionLive } from '~api/lib/transaction.js'
import {
  AccountCleanupQueueLive,
  processAccountCleanups,
} from '~api/modules/account-deletion/application/account-cleanup.job.js'
import { cleanUpAccount } from '~api/modules/account-deletion/application/clean-up-account.command.js'
import { AccountDeletionRepositoryLive } from '~api/modules/account-deletion/infrastructure/account-deletion.repository.postgres.js'
import { XpRepositoryLive } from '~api/modules/learning-xp/infrastructure/learning-xp.repository.postgres.js'
import { MockExamRepositoryLive } from '~api/modules/mock-exams/infrastructure/mock-exam.repository.postgres.js'
import { NotificationsRepositoryLive } from '~api/modules/notifications/infrastructure/notifications.repository.postgres.js'
import { OralStudyRepositoryLive } from '~api/modules/oral-study/infrastructure/oral-study.repository.postgres.js'
import { PreparationRepositoryLive } from '~api/modules/preparation/infrastructure/preparation.repository.postgres.js'
import { QualificationChecklistRepositoryLive } from '~api/modules/qualification-process/infrastructure/qualification-checklist.repository.postgres.js'
import { StaffRepositoryLive } from '~api/modules/staff/infrastructure/staff.repository.postgres.js'
import { StreakRepositoryLive } from '~api/modules/streak/infrastructure/streak.repository.postgres.js'
import { SubmissionsRepositoryLive } from '~api/modules/submissions/infrastructure/submissions.repository.postgres.js'
import { StudyRepositoryLive } from '~api/modules/written-study/infrastructure/study.repository.postgres.js'
import { makeTestStoreLayer } from '~api/test/job-queue.js'
import { userReferencingRowCounts } from '~api/test/sql/database-catalogue.js'

const cleanupServices = Layer.mergeAll(
  TransactionLive,
  AccountDeletionRepositoryLive,
  PreparationRepositoryLive,
  StudyRepositoryLive,
  OralStudyRepositoryLive,
  MockExamRepositoryLive,
  QualificationChecklistRepositoryLive,
  XpRepositoryLive,
  StreakRepositoryLive,
  SubmissionsRepositoryLive,
  NotificationsRepositoryLive,
  StaffRepositoryLive,
)

export const cleanUpFixtureAccount = (userId: UserId) =>
  Effect.runPromise(
    cleanUpAccount(userId).pipe(
      Effect.provide(cleanupServices.pipe(Layer.provide(databaseLayerFromConfig))),
      Effect.scoped,
    ),
  )

export const withAccountCleanupWorker = <A>(run: () => Promise<A>) =>
  Effect.runPromise(
    Effect.gen(function* () {
      yield* Effect.forkScoped(processAccountCleanups)

      return yield* Effect.promise(run)
    }).pipe(
      Effect.provide(
        Layer.mergeAll(cleanupServices, AccountCleanupQueueLive).pipe(
          Layer.provideMerge(makeTestStoreLayer()),
        ),
      ),
      Effect.scoped,
    ),
  )

export const rowsReferencingUser = (userId: UserId) =>
  Effect.runPromise(
    userReferencingRowCounts(userId).pipe(Effect.provide(databaseLayerFromConfig), Effect.scoped),
  )
