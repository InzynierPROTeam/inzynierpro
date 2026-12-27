import { expect } from '@effect/vitest'
import { PathScopeVersionId } from '@inzpro/domain/modules/learning-content/path-scope'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Duration, Effect, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { onOwnServer } from '~backend/testing/OwnServer.js'
import { integration } from '~backend/testing/SharedApi.js'

import { MaterialUpdateRepository } from '../../application/ports/MaterialUpdateRepository.js'
import { MaterialUpdateRunId } from '../../domain/MaterialUpdate.js'
import * as SqlMaterialUpdateRepository from './SqlMaterialUpdateRepository.js'

const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000001')
const otherPathId = QualificationPathId.make('10000000-0000-7000-8000-000000000002')
const lookback = Duration.days(1)

const newRunId = SecureRandom.SecureRandom.use(secureRandom => secureRandom.uuidV7()).pipe(
  Effect.map(id => MaterialUpdateRunId.make(id)),
)

integration('SqlMaterialUpdateRepository', shared => {
  shared.layer(onOwnServer('material_update_windows', SqlMaterialUpdateRepository.layer))(it => {
    it.effect('opens each window where the last one of the path ended', () =>
      Effect.gen(function* () {
        const materialUpdateRepository = yield* MaterialUpdateRepository
        const runId = yield* newRunId

        const first = Option.getOrThrow(
          yield* materialUpdateRepository.start(pathId, runId, lookback),
        )

        const repeated = yield* materialUpdateRepository.start(pathId, runId, lookback)

        const other = Option.getOrThrow(
          yield* materialUpdateRepository.start(otherPathId, runId, lookback),
        )

        const next = Option.getOrThrow(
          yield* materialUpdateRepository.start(pathId, yield* newRunId, lookback),
        )

        const span = (window: typeof first.window) =>
          Duration.toHours(DateTime.distance(window.from, window.until))

        expect(repeated).toEqual(Option.none())
        expect(span(first.window)).toBeCloseTo(24, 1)
        expect(span(other.window)).toBeCloseTo(24, 1)
        expect(next.window.from).toEqual(first.window.until)

        yield* materialUpdateRepository.recordChanges(next.id, { written: [], oral: [] })

        const versionId = PathScopeVersionId.make(yield* newRunId)
        const at = next.window.from

        expect(
          Option.isSome(yield* materialUpdateRepository.startScopeChange(pathId, versionId, at)),
        ).toBe(true)
        expect(yield* materialUpdateRepository.startScopeChange(pathId, versionId, at)).toEqual(
          Option.none(),
        )
      }),
    )
  })
})
