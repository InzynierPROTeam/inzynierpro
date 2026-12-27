import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as SourceAccessStubs from '../../testing/SourceAccessStubs.js'
import { learner, pathId } from '../../testing/SourceSamples.js'
import { PathScopeReader } from '../ports/PathScopeReader.js'
import * as GetPathScopeQuery from './GetPathScopeQuery.js'

describe('GetPathScopeQuery', () => {
  it.effect('tells a learner of the path whose list they study instead of their own', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const found = yield* GetPathScopeQuery.execute({ userId: learner, pathId })

      expect(found.notice).toEqual(Option.some({ listLabel: 'Spring list' }))
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          SourceAccessStubs.pathAccess(journal),
          Layer.mock(PathScopeReader, {
            studiedBy: () =>
              Effect.succeedSome({
                label: 'Spring list',
                namesSessions: true,
                namesLearnerSession: false,
                learnerHasSession: true,
              }),
          }),
        ),
      ),
    )
  })
})
