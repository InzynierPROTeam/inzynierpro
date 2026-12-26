import { describe, expect, it } from '@effect/vitest'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Effect, Layer, Option } from 'effect'

import { actId, eliBuild } from '../../testing/EliSamples.js'
import { buildId } from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { EliBuildBacklogReader } from '../ports/EliBuildBacklogReader.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { EliBuildRepository } from '../ports/EliBuildRepository.js'
import { EliBuildScheduler } from '../ports/EliBuildScheduler.js'
import { ReferenceDocumentRepository } from '../ports/ReferenceDocumentRepository.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as EliBuildStart from './EliBuildStart.js'

const unused = Layer.mergeAll(
  Layer.mock(EliBuildRepository, {}),
  Layer.mock(EliBuildScheduler, {}),
  Layer.mock(SourceReader, {}),
)

describe('EliBuildStart', () => {
  it.effect('joins the build of the same act that is still waiting', () =>
    Effect.gen(function* () {
      const started = yield* EliBuildStart.startBuild({
        actorId: SourceUploadStubs.manager,
        identifier: EliIdentifier.make(actId),
        amendments: Option.none(),
      })

      expect(started).toEqual({ id: buildId })
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          unused,
          Layer.mock(EliBuildReader, { latest: () => Effect.succeedSome(eliBuild()) }),
          Layer.mock(EliBuildBacklogReader, { isQueued: () => Effect.succeed(true) }),
          Layer.mock(ReferenceDocumentRepository, { lockEliIdentifier: () => Effect.void }),
        ),
      ),
    ),
  )
})
