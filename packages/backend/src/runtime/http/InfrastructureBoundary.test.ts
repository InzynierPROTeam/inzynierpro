import { describe, expect, it } from '@effect/vitest'
import { InternalServerError } from '@inzpro/api-contracts/utils/api-error'
import { Cause, Effect, Layer, Logger, References } from 'effect'
import { HttpServer } from 'effect/http'
import {
  HttpApi,
  HttpApiBuilder,
  HttpApiEndpoint,
  HttpApiGroup,
  HttpApiTest,
} from 'effect/http-api'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import * as InfrastructureBoundary from './InfrastructureBoundary.js'

const cause = new Error('relation "test" does not exist')

const ProbeApi = HttpApi.make('probe')
  .add(HttpApiGroup.make('Probe').add(HttpApiEndpoint.get('Read', '/probe')))
  .middleware(InfrastructureBoundary.InfrastructureBoundary)

const failingProbe = HttpApiBuilder.group(ProbeApi, 'Probe', handlers =>
  handlers.handle('Read', () =>
    Effect.fail(new InfrastructureError({ service: 'TestReader', cause })),
  ),
)

const entryOf = ({ message, cause, fiber }: Logger.Options<unknown>) => ({
  message,
  failure: Cause.squash(cause),
  annotations: fiber.getRef(References.CurrentLogAnnotations),
})

describe('InfrastructureBoundary', () => {
  it.effect('answers 500 without the cause and logs the failure once', () =>
    Effect.gen(function* () {
      const entries: Array<ReturnType<typeof entryOf>> = []

      const recorder = Logger.make(options => {
        entries.push(entryOf(options))
      })

      const failure = yield* Effect.gen(function* () {
        const client = yield* HttpApiTest.groups(ProbeApi, ['Probe'])

        return yield* Effect.flip(client.Probe.Read())
      }).pipe(
        Effect.scoped,
        Effect.provide(
          Layer.mergeAll(
            failingProbe.pipe(Layer.provideMerge(InfrastructureBoundary.layer)),
            HttpServer.layerServices,
            Logger.layer([recorder]),
          ),
        ),
      )

      expect(failure).toEqual(new InternalServerError())
      expect(entries).toEqual([
        {
          message: ['Infrastructure failure'],
          failure: cause,
          annotations: {
            'error.type': 'TestReader',
            'http.endpoint': 'Probe.Read',
          },
        },
      ])
    }),
  )
})
