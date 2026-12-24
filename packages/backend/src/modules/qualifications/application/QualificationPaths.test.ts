import { describe, expect, it } from '@effect/vitest'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer, Option } from 'effect'

import { QualificationCatalogueReader } from './ports/QualificationCatalogueReader.js'
import { QualificationPathRepository } from './ports/QualificationPathRepository.js'
import { QualificationPaths } from './QualificationPaths.js'

const pathId = QualificationPathId.make('0190a000-0000-7000-8000-000000000001')

describe('QualificationPaths', () => {
  it.effect('takes the shared or the exclusive lock that was asked for', () => {
    const locks: Array<string> = []

    const lock = (kind: string) => () =>
      Effect.sync(() => {
        locks.push(kind)
      })

    const ports = Layer.merge(
      Layer.mock(QualificationCatalogueReader)({
        pathIds: () => Effect.succeed([pathId]),
      }),
      Layer.mock(QualificationPathRepository)({
        lockShared: lock('shared'),
        lockExclusive: lock('exclusive'),
      }),
    )

    return Effect.gen(function* () {
      const qualificationPaths = yield* QualificationPaths

      expect(yield* qualificationPaths.page(Option.none(), 1)).toEqual([pathId])
      yield* qualificationPaths.lockShared(pathId)
      yield* qualificationPaths.lockExclusive(pathId)

      expect(locks).toEqual(['shared', 'exclusive'])
    }).pipe(Effect.provide(QualificationPaths.layer.pipe(Layer.provide(ports))))
  })
})
