import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import { QualificationDirectoryReader } from './ports/QualificationDirectoryReader.js'
import { QualificationDirectory } from './QualificationDirectory.js'

describe('QualificationDirectory', () => {
  it.effect('answers with what the catalogue holds', () =>
    Effect.gen(function* () {
      const qualificationDirectory = yield* QualificationDirectory

      expect(yield* qualificationDirectory.chambers).toEqual([])
    }).pipe(
      Effect.provide(
        QualificationDirectory.layer.pipe(
          Layer.provide(Layer.mock(QualificationDirectoryReader, { chambers: Effect.succeed([]) })),
        ),
      ),
    ),
  )
})
