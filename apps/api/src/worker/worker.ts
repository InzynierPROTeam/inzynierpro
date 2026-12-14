import { databaseLayer } from '@inzpro/db'
import { Duration, Effect, Layer, Schedule } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { PersistedQueue } from 'effect/persistence'
import { processEnv } from '~api/lib/env.js'
import { jobQueueStoreLayer } from '~api/lib/job-queue.js'
import { processTelemetryLayer } from '~api/lib/observability.js'
import { TransactionLive } from '~api/lib/transaction.js'
import {
  AccountCleanupQueueLive,
  processAccountCleanups,
} from '~api/modules/account-deletion/application/account-cleanup.job.js'
import { AccountDeletionRepositoryLive } from '~api/modules/account-deletion/infrastructure/account-deletion.repository.postgres.js'
import { BackgroundJobsReader } from '~api/modules/background-jobs/application/background-jobs.reader.js'
import { recordJobBacklog } from '~api/modules/background-jobs/application/job-backlog.service.js'
import { BackgroundJobsReaderLive } from '~api/modules/background-jobs/infrastructure/background-jobs.reader.postgres.js'
import {
  ContentUploadPurgeQueueLive,
  processContentUploadPurges,
  scheduleContentUploadPurges,
} from '~api/modules/learning-content/application/content-upload-purge.job.js'
import { ContentUploadReaderLive } from '~api/modules/learning-content/infrastructure/content-upload.reader.postgres.js'
import { ContentUploadRepositoryLive } from '~api/modules/learning-content/infrastructure/content-upload.repository.postgres.js'
import { fileStorageS3LayerFromConfig } from '~api/modules/learning-content/infrastructure/file-storage.service.s3.js'
import { XpReaderLive } from '~api/modules/learning-xp/infrastructure/learning-xp.reader.postgres.js'
import { XpRepositoryLive } from '~api/modules/learning-xp/infrastructure/learning-xp.repository.postgres.js'
import { ReviewSchedulerLive } from '~api/modules/learning/application/review-scheduler.service.js'
import {
  MaterialUpdateRunQueueLive,
  processMaterialUpdateRuns,
  scheduleMaterialUpdateRuns,
} from '~api/modules/material-updates/application/material-update-run.job.js'
import { MaterialUpdateReaderLive } from '~api/modules/material-updates/infrastructure/material-update.reader.postgres.js'
import { MaterialUpdateRepositoryLive } from '~api/modules/material-updates/infrastructure/material-update.repository.postgres.js'
import {
  AttemptDeadlineQueueLive,
  processAttemptDeadlines,
} from '~api/modules/mock-exams/application/attempt-deadline.job.js'
import { MockExamReaderLive } from '~api/modules/mock-exams/infrastructure/mock-exam.reader.postgres.js'
import { MockExamRepositoryLive } from '~api/modules/mock-exams/infrastructure/mock-exam.repository.postgres.js'
import { NotificationsRepositoryLive } from '~api/modules/notifications/infrastructure/notifications.repository.postgres.js'
import { OralStudyRepositoryLive } from '~api/modules/oral-study/infrastructure/oral-study.repository.postgres.js'
import { PreparationReaderLive } from '~api/modules/preparation/infrastructure/preparation.reader.postgres.js'
import { PreparationRepositoryLive } from '~api/modules/preparation/infrastructure/preparation.repository.postgres.js'
import { QualificationPathsReaderLive } from '~api/modules/qualification-paths/infrastructure/qualification-paths.reader.postgres.js'
import { QualificationChecklistRepositoryLive } from '~api/modules/qualification-process/infrastructure/qualification-checklist.repository.postgres.js'
import { StaffRepositoryLive } from '~api/modules/staff/infrastructure/staff.repository.postgres.js'
import { StreakReaderLive } from '~api/modules/streak/infrastructure/streak.reader.postgres.js'
import { StreakRepositoryLive } from '~api/modules/streak/infrastructure/streak.repository.postgres.js'
import { RedactionRepositoryLive } from '~api/modules/submissions/infrastructure/redaction.repository.postgres.js'
import { SubmissionsRepositoryLive } from '~api/modules/submissions/infrastructure/submissions.repository.postgres.js'
import {
  PurgeQueueLive,
  processRedactions,
} from '~api/modules/work-items/application/redaction.job.js'
import { StudyReaderLive } from '~api/modules/written-study/infrastructure/study.reader.postgres.js'
import { StudyRepositoryLive } from '~api/modules/written-study/infrastructure/study.repository.postgres.js'

// EXTERNAL: Building Effect's SQL job store also runs its migrations.
export const BackgroundJobsLive = Layer.unwrap(
  Effect.map(processEnv, config =>
    Layer.mergeAll(
      BackgroundJobsReaderLive,
      AttemptDeadlineQueueLive,
      TransactionLive,
      MockExamReaderLive,
      MockExamRepositoryLive,
      PreparationRepositoryLive,
      PreparationReaderLive,
      StudyReaderLive,
      StudyRepositoryLive,
      ReviewSchedulerLive,
      StreakReaderLive,
      StreakRepositoryLive,
      XpReaderLive,
      XpRepositoryLive,
      NotificationsRepositoryLive,
      MaterialUpdateRunQueueLive,
      MaterialUpdateReaderLive,
      MaterialUpdateRepositoryLive,
      QualificationPathsReaderLive,
      AccountCleanupQueueLive,
      AccountDeletionRepositoryLive,
      OralStudyRepositoryLive,
      QualificationChecklistRepositoryLive,
      SubmissionsRepositoryLive,
      StaffRepositoryLive,
      RedactionRepositoryLive,
      PurgeQueueLive,
      ContentUploadPurgeQueueLive,
      ContentUploadReaderLive,
      ContentUploadRepositoryLive,
    ).pipe(
      Layer.provideMerge(jobQueueStoreLayer()),
      Layer.provideMerge(databaseLayer({ url: config.DATABASE_URL })),
      Layer.provideMerge(processTelemetryLayer('inzpro-worker', config)),
    ),
  ),
)

const recordBacklog = recordJobBacklog().pipe(
  Effect.catchCause(cause => Effect.logWarning('Could not read the background job backlog', cause)),
  Effect.repeat(Schedule.spaced(Duration.minutes(1))),
)

// EXTERNAL: Effect cleanup retains completed jobs for 30 days by default; their IDs remain deduplicated during that period. Failed jobs remain stored.
const CleanupLive = PersistedQueue.layerCleanup()

const QueueReadinessLive = Layer.effectDiscard(
  BackgroundJobsReader.use(backgroundJobsReader => backgroundJobsReader.backlog),
)

export const WorkerLive = Layer.effectDiscard(
  Effect.gen(function* () {
    yield* Effect.forkScoped(recordBacklog)
    yield* Effect.forkScoped(processAttemptDeadlines)
    yield* Effect.forkScoped(scheduleMaterialUpdateRuns)
    yield* Effect.forkScoped(processMaterialUpdateRuns)
    yield* Effect.forkScoped(processAccountCleanups)
    yield* Effect.forkScoped(processRedactions)
    yield* Effect.forkScoped(scheduleContentUploadPurges)
    yield* Effect.forkScoped(processContentUploadPurges)

    yield* Effect.logInfo('Worker started')
    yield* Effect.addFinalizer(() => Effect.logInfo('Worker stopped'))
  }),
).pipe(
  Layer.provideMerge(CleanupLive),
  Layer.provide(fileStorageS3LayerFromConfig),
  Layer.provide(SecureRandom.layerWebCrypto),
  Layer.provideMerge(QueueReadinessLive),
  Layer.provideMerge(BackgroundJobsLive),
)
