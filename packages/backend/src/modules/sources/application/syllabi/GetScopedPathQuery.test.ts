import { describe, expect, it } from '@effect/vitest'
import { PathScopeVersion } from '@inzpro/domain/modules/learning-content/path-scope'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { SyllabusNotFound } from '../../domain/syllabi/SyllabusErrors.js'
import { documentId, pathId } from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { PathScopeReader } from '../ports/PathScopeReader.js'
import * as GetScopedPathQuery from './GetScopedPathQuery.js'

const { manager } = SourceUploadStubs

const version = {
  version: PathScopeVersion.make(1),
  label: 'Spring list',
  sessionIds: [],
  documents: [],
}

const document = { id: documentId, abbreviation: 'PB', title: 'Building law' }

const reading = (versions: ReadonlyArray<typeof version>) =>
  GetScopedPathQuery.execute({ actorId: manager, pathId }).pipe(
    Effect.provide(
      Layer.mergeAll(
        SourceUploadStubs.staffServices(makeJournal()),
        Layer.mock(PathScopeReader, {
          versions: () => Effect.succeed(versions),
          documents: () => Effect.succeed([document]),
        }),
      ),
    ),
  )

describe('GetScopedPathQuery', () => {
  it.effect('reads the documents of a path and its lists', () =>
    Effect.gen(function* () {
      expect(yield* reading([version])).toEqual({ documents: [document], versions: [version] })
    }),
  )

  it.effect('does not know a path without a list', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(reading([]))).toEqual(new SyllabusNotFound())
    }),
  )
})
