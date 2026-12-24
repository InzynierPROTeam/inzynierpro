import { expect } from '@effect/vitest'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { Effect, Layer } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { EliBuildBacklogReader } from '../../application/ports/EliBuildBacklogReader.js'
import { EliBuildScheduler } from '../../application/ports/EliBuildScheduler.js'
import * as EliBuildQueue from './EliBuildQueue.js'

const buildId = EliBuildId.make('0198a000-0000-7000-8000-0000000000e1')

const neighbourId = EliBuildId.make('0198a000-0000-7000-8000-0000000000e2')

const queue = onTestDatabase(
  EliBuildQueue.layer.pipe(
    Layer.provide(JobBacklogReader.layer),
    Layer.provide(SecureRandom.layerWebCrypto),
  ),
)

integration('the queue of ELI builds', shared => {
  shared.layer(queue)(it => {
    it.effect('knows the builds that wait and no other', () =>
      Effect.gen(function* () {
        const eliBuildScheduler = yield* EliBuildScheduler
        const eliBuildBacklogReader = yield* EliBuildBacklogReader

        yield* eliBuildScheduler.offer(buildId)

        expect(yield* eliBuildBacklogReader.isQueued(buildId)).toBe(true)
        expect(yield* eliBuildBacklogReader.isQueued(neighbourId)).toBe(false)
      }),
    )
  })
})
