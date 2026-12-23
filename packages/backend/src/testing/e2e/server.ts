import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { dirname } from 'node:path'

import { NodeHttpServer, NodeRuntime } from '@effect/platform-node'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { layer as EmailLayer } from '@inzpro/email/email-service'
import { Config, Duration, Effect, Layer, Schedule } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { HttpClient } from 'effect/http'
import { Transaction } from '~backend/database/Transaction.js'
import { httpServerLayer } from '~backend/http.js'
import { workerApplication } from '~backend/layers.js'
import * as LearningContent from '~backend/modules/learning-content/layers.js'
import { processEliBuilds } from '~backend/modules/source-editorial/application/EliBuildJob.js'
import * as Sources from '~backend/modules/sources/layers.js'
import { env } from '~backend/runtime/config/Environment.js'
import { outboxAdapter } from '~backend/runtime/email/DevelopmentOutbox.js'
import { jobQueueStoreLayer } from '~backend/runtime/jobs/JobQueue.js'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'
import * as S3FileStorage from '~backend/runtime/storage/S3FileStorage.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { Supervision } from '~backend/runtime/worker/Supervision.js'
import { seedMaterialUpdateNoticesForEmailDomain } from '~backend/seed/MaterialUpdates.js'
import { seedTechnicalCatalogue } from '~backend/seed/TechnicalCatalogue.js'
import { testDatabaseLayer } from '~backend/testing/DatabaseLayer.js'
import { recordedEli } from '~backend/testing/legacy/EliFixtures.js'

import { catalogueTestTime, fixedWallClockLayer } from '../Clock.js'
import { technicalPathA } from '../legacy/Preparation.js'

const materialUpdateEmailDomain = 'material-updates.example.com'

const noticeMaterialUpdateLearners = seedMaterialUpdateNoticesForEmailDomain(
  QualificationPathId.make(technicalPathA),
  materialUpdateEmailDomain,
  catalogueTestTime,
).pipe(
  Effect.catchCause(cause => Effect.logWarning('Could not seed material update notices', cause)),
  Effect.repeat(Schedule.spaced(Duration.millis(250))),
  Effect.provide(testDatabaseLayer),
)

const program = Effect.gen(function* () {
  const config = yield* env
  const outbox = yield* Config.String('E2E_OUTBOX')

  yield* Effect.promise(async () => {
    await mkdir(dirname(outbox), { recursive: true })
    await writeFile(outbox, '', { mode: 0o600 })
  })

  yield* seedTechnicalCatalogue.pipe(
    Effect.provide(
      Layer.mergeAll(
        Transaction.layer,
        S3FileStorage.configured(config.FILE_STORAGE),
        fixedWallClockLayer(catalogueTestTime),
      ).pipe(Layer.provideMerge(testDatabaseLayer)),
    ),
    Effect.scoped,
  )

  yield* Effect.forkDetach(noticeMaterialUpdateLearners)

  const eliWorker = Layer.effectDiscard(
    Supervision.use(supervision => supervision.supervise('processEliBuilds', processEliBuilds)),
  ).pipe(
    Layer.provide(Supervision.layer),
    Layer.provide(LearningContent.eliBuild),
    Layer.provide([
      workerApplication.pipe(Layer.provide(jobQueueStoreLayer()), Layer.provide(testDatabaseLayer)),
      LearningContent.eliBaseText.pipe(
        Layer.provideMerge([
          Sources.eliClient.pipe(Layer.provide(Layer.succeed(HttpClient.HttpClient, recordedEli))),
          LearningContent.eliDocumentParser,
        ]),
      ),
      FileUploads.layer.pipe(
        Layer.provideMerge(S3FileStorage.configured(config.FILE_STORAGE)),
        Layer.provide([
          StoredFiles.layer.pipe(Layer.provide(testDatabaseLayer)),
          SecureRandom.layerWebCrypto,
        ]),
      ),
    ]),
  )

  return yield* Layer.launch(
    Layer.mergeAll(
      eliWorker,
      httpServerLayer(config).pipe(
        Layer.provide(NodeHttpServer.layer(createServer, { port: config.PORT })),
        Layer.provide(EmailLayer(outboxAdapter(outbox))),
        Layer.provide(fixedWallClockLayer(catalogueTestTime)),
      ),
    ),
  )
})

NodeRuntime.runMain(program)
