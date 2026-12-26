import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { chamberId, syllabusSeriesSample } from '../../testing/SyllabusSamples.js'
import { SyllabusReader } from '../ports/SyllabusReader.js'
import * as GetSyllabusOptionsQuery from './GetSyllabusOptionsQuery.js'

const chambers = [{ id: chamberId, code: 'piib', shortName: 'PIIB' }]

describe('GetSyllabusOptionsQuery', () => {
  it.effect('gathers what a list can be made of', () =>
    Effect.gen(function* () {
      const options = yield* GetSyllabusOptionsQuery.execute(SourceUploadStubs.manager)

      expect(options).toEqual({
        series: [syllabusSeriesSample],
        chambers,
        sessions: [],
        paths: [],
      })
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          SourceUploadStubs.staffServices(makeJournal()),
          Layer.mock(SyllabusReader, { series: Effect.succeed([syllabusSeriesSample]) }),
          Layer.mock(QualificationDirectory, {
            chambers: Effect.succeed(chambers),
            sessions: Effect.succeed([]),
            paths: Effect.succeed([]),
          }),
        ),
      ),
    ),
  )
})
