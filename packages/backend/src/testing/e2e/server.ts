import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { dirname } from 'node:path'

import { NodeHttpServer, NodeRuntime } from '@effect/platform-node'
import { databaseLayerFromConfig } from '@inzpro/db'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { layer as EmailLayer } from '@inzpro/email/email-service'
import { Clock, Config, Duration, Effect, Layer, Schedule } from 'effect'
import { HttpClient } from 'effect/http'
import { httpServerLayer } from '~api/http.js'
import { workerApplication } from '~api/layers.js'
import { outboxAdapter } from '~api/lib/email-outbox.js'
import { env } from '~api/lib/env.js'
import { jobQueueStoreLayer } from '~api/lib/job-queue.js'
import { Transaction } from '~api/lib/transaction.js'
import * as FileStorageS3 from '~api/modules/learning-content/infrastructure/file-storage.service.s3.js'
import * as LearningContent from '~api/modules/learning-content/layers.js'
import { processEliBuilds } from '~api/modules/source-editorial/application/eli-build.job.js'
import { seedMaterialUpdateNoticesForEmailDomain } from '~api/seed/material-updates.js'
import { seedTechnicalCatalogue } from '~api/seed/technical-catalogue.js'
import { recordedEli } from '~api/test/eli-fixtures.js'

import { catalogueTestTime, fixedWallClockLayer, liveTimeRateLimiterLayer } from './clock.js'
import { technicalPathA } from './preparation.js'

const materialUpdateEmailDomain = 'material-updates.example.com'

const noticeMaterialUpdateLearners = seedMaterialUpdateNoticesForEmailDomain(
  QualificationPathId.make(technicalPathA),
  materialUpdateEmailDomain,
  catalogueTestTime,
).pipe(
  Effect.catchCause(cause => Effect.logWarning('Could not seed material update notices', cause)),
  Effect.repeat(Schedule.spaced(Duration.millis(250))),
  Effect.provide(databaseLayerFromConfig),
)

const program = Effect.gen(function* () {
  const config = yield* env
  const outbox = yield* Config.String('E2E_OUTBOX')
  const liveClock = yield* Clock.Clock

  yield* Effect.promise(async () => {
    await mkdir(dirname(outbox), { recursive: true })
    await writeFile(outbox, '', { mode: 0o600 })
  })

  yield* seedTechnicalCatalogue.pipe(
    Effect.provide(
      Layer.mergeAll(
        Transaction.layer,
        FileStorageS3.configured(config.FILE_STORAGE),
        fixedWallClockLayer(catalogueTestTime),
      ).pipe(Layer.provideMerge(databaseLayerFromConfig)),
    ),
    Effect.scoped,
  )

  yield* Effect.forkDetach(noticeMaterialUpdateLearners)

  const eliWorker = Layer.effectDiscard(Effect.forkScoped(processEliBuilds)).pipe(
    Layer.provide(LearningContent.eliBuild),
    Layer.provide([
      workerApplication.pipe(
        Layer.provide(jobQueueStoreLayer()),
        Layer.provide(databaseLayerFromConfig),
      ),
      LearningContent.eliBaseText.pipe(
        Layer.provideMerge([
          LearningContent.eli.pipe(
            Layer.provide(Layer.succeed(HttpClient.HttpClient, recordedEli)),
          ),
          LearningContent.eliDocumentParser,
        ]),
      ),
      FileStorageS3.configured(config.FILE_STORAGE),
    ]),
  )

  return yield* Layer.launch(
    Layer.mergeAll(
      eliWorker,
      httpServerLayer(config, {
        rateLimiterLayer: liveTimeRateLimiterLayer(liveClock),
      }).pipe(
        Layer.provide(NodeHttpServer.layer(createServer, { port: config.PORT })),
        Layer.provide(EmailLayer(outboxAdapter(outbox))),
        Layer.provide(fixedWallClockLayer(catalogueTestTime)),
      ),
    ),
  )
})

NodeRuntime.runMain(program)
