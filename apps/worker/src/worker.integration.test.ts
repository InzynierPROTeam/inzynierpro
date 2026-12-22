import { NodeServices } from '@effect/platform-node'
import { describe, expect, it } from '@effect/vitest'
import { databaseLayerFromConfig, migrate } from '@inzpro/backend/database'
import { Config, Deferred, Effect, Layer, Logger, Redacted, References } from 'effect'

import * as EnvProvider from './env.js'
import * as Worker from './worker.js'

const scheduledOnStartUp = 'content-upload-purges'

const migrateDatabase = migrate.pipe(
  Effect.provide(Layer.mergeAll(databaseLayerFromConfig, NodeServices.layer)),
)

describe('worker', () => {
  it.live('starts, completes a job it schedules and stops', () =>
    Effect.gen(function* () {
      const completed = yield* Deferred.make<void>()
      const messages: Array<string> = []

      const recorder = Logger.make(({ message, fiber }) => {
        const text = String(message)
        const { 'app.job.queue': queue } = fiber.getRef(References.CurrentLogAnnotations)

        messages.push(text)

        if (text === 'Background job completed' && queue === scheduledOnStartUp) {
          Deferred.doneUnsafe(completed, Effect.void)
        }
      })

      const databaseUrl = yield* Config.Redacted('DATABASE_URL')

      expect(Redacted.value(databaseUrl)).toContain('_worker_app')

      yield* migrateDatabase
      yield* Layer.build(Worker.layer).pipe(
        Effect.andThen(Deferred.await(completed)),
        Effect.scoped,
        Effect.provide(Logger.layer([recorder])),
      )

      expect(messages).toContain('Worker started')
      expect(messages).toContain('Worker stopped')
      expect(messages).not.toContain('Background job queue is unavailable')
    }).pipe(Effect.provide(EnvProvider.layer)),
  )
})
