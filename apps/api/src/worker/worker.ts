import { databaseLayer } from '@inzpro/db'
import { Duration, Effect, Layer, Schedule } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { FetchHttpClient } from 'effect/http'
import { PersistedQueue } from 'effect/persistence'
import { workerApplication } from '~api/layers.js'
import { processEnv } from '~api/lib/env.js'
import { jobQueueStoreLayer } from '~api/lib/job-queue.js'
import { processTelemetryLayer } from '~api/lib/observability.js'
import { processAccountCleanups } from '~api/modules/account-deletion/application/account-cleanup.job.js'
import { BackgroundJobsReader } from '~api/modules/background-jobs/application/background-jobs.reader.js'
import { recordJobBacklog } from '~api/modules/background-jobs/application/job-backlog.query.js'
import {
  processContentUploadPurges,
  scheduleContentUploadPurges,
} from '~api/modules/learning-content/application/content-upload-purge.job.js'
import * as LearningContent from '~api/modules/learning-content/layers.js'
import {
  processMaterialUpdateRuns,
  scheduleMaterialUpdateRuns,
} from '~api/modules/material-updates/application/material-update-run.job.js'
import { processAttemptDeadlines } from '~api/modules/mock-exams/application/attempt-deadline.job.js'
import { processEliBuilds } from '~api/modules/source-editorial/application/eli-build.job.js'
import { recoverEditionReviews } from '~api/modules/work-items/application/recover-edition-reviews.command.js'
import { processRedactions } from '~api/modules/work-items/application/redaction.job.js'

// EXTERNAL: Building Effect's SQL job store also runs its migrations.
export const backgroundJobs = Layer.unwrap(
  Effect.map(processEnv, config =>
    workerApplication.pipe(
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
// TODO: Decide how long failed jobs are kept; their stored failures can hold more than IDs.
const cleanup = PersistedQueue.layerCleanup()

const recoverReviews = recoverEditionReviews().pipe(
  Effect.tapError(error => Effect.logWarning('Could not recover edition reviews', error)),
  Effect.retry(Schedule.spaced(Duration.minutes(1))),
)

const queueReadiness = Layer.effectDiscard(
  BackgroundJobsReader.use(backgroundJobsReader => backgroundJobsReader.backlog),
)

export const layer = Layer.effectDiscard(
  Effect.gen(function* () {
    yield* Effect.forkScoped(recordBacklog)
    yield* Effect.forkScoped(processAttemptDeadlines)
    yield* Effect.forkScoped(scheduleMaterialUpdateRuns)
    yield* Effect.forkScoped(processMaterialUpdateRuns)
    yield* Effect.forkScoped(processAccountCleanups)
    yield* Effect.forkScoped(processRedactions)
    yield* Effect.forkScoped(scheduleContentUploadPurges)
    yield* Effect.forkScoped(processContentUploadPurges)
    yield* Effect.forkScoped(recoverReviews)
    yield* Effect.forkScoped(processEliBuilds)

    yield* Effect.logInfo('Worker started')
    yield* Effect.addFinalizer(() => Effect.logInfo('Worker stopped'))
  }),
).pipe(
  Layer.provideMerge(cleanup),
  Layer.provide(LearningContent.eliBuild),
  Layer.provide([
    LearningContent.storage,
    LearningContent.eliBaseText.pipe(
      Layer.provideMerge([
        LearningContent.eli.pipe(Layer.provide(FetchHttpClient.layer)),
        LearningContent.eliDocumentParser,
      ]),
    ),
  ]),
  Layer.provide(SecureRandom.layerWebCrypto),
  Layer.provideMerge(queueReadiness),
  Layer.provideMerge(backgroundJobs),
)
