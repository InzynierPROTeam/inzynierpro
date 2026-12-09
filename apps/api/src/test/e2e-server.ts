import { appendFile, mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { dirname } from 'node:path'

import { NodeHttpServer, NodeRuntime } from '@effect/platform-node'
import { databaseLayerFromConfig } from '@inzpro/db'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { layer as EmailLayer } from '@inzpro/email/email-service'
import type { EmailAdapter } from '@opencoredev/email-sdk'
import { memoryAdapter } from '@opencoredev/email-sdk/testing'
import { Clock, Config, Duration, Effect, Layer, Schedule } from 'effect'
import { httpServerLayer } from '~api/http.js'
import { env } from '~api/lib/env.js'
import { fileStorageS3Layer } from '~api/modules/learning-content/infrastructure/file-storage.service.s3.js'
import { seedMaterialUpdateNoticesForEmailDomain } from '~api/seed/material-updates.js'
import { seedTechnicalCatalogue } from '~api/seed/technical-catalogue.js'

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

const outboxAdapter = (path: string): EmailAdapter => {
  const memory = memoryAdapter('e2e-outbox')

  return {
    ...memory,
    send: async (message, context) => {
      await appendFile(path, `${JSON.stringify({ to: message.to, text: message.text })}\n`)

      return memory.send(message, context)
    },
  }
}

const program = Effect.gen(function* () {
  const config = yield* env
  const outbox = yield* Config.String('E2E_OUTBOX')
  const liveClock = yield* Clock.Clock

  yield* Effect.promise(async () => {
    await mkdir(dirname(outbox), { recursive: true })
    await writeFile(outbox, '')
  })

  yield* seedTechnicalCatalogue.pipe(
    Effect.provide(
      Layer.mergeAll(
        databaseLayerFromConfig,
        fileStorageS3Layer(config.FILE_STORAGE),
        fixedWallClockLayer(catalogueTestTime),
      ),
    ),
    Effect.scoped,
  )

  yield* Effect.forkDetach(noticeMaterialUpdateLearners)

  return yield* Layer.launch(
    httpServerLayer(config, liveTimeRateLimiterLayer(liveClock)).pipe(
      Layer.provide(NodeHttpServer.layer(createServer, { port: config.PORT })),
      Layer.provide(EmailLayer(outboxAdapter(outbox))),
      Layer.provide(fixedWallClockLayer(catalogueTestTime)),
    ),
  )
})

NodeRuntime.runMain(program)
