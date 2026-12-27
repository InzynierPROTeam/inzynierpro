import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as SourceAccessStubs from '../../testing/SourceAccessStubs.js'
import { learner, pathId } from '../../testing/SourceSamples.js'
import { PathScopeReader } from '../ports/PathScopeReader.js'
import * as GetPathScopeQuery from './GetPathScopeQuery.js'

describe('GetPathScopeQuery', () => {
  it.effect('tells a learner of the path whether each list covers their session', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const found = yield* GetPathScopeQuery.execute({ userId: learner, pathId })

      expect(found).toEqual({
        acts: Option.some({ listLabel: 'Spring list', isCurrent: false }),
        standards: Option.none(),
      })
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          SourceAccessStubs.pathAccess(journal),
          Layer.mock(PathScopeReader, {
            studiedBy: () =>
              Effect.succeedSome({
                actsLabel: Option.some('Spring list'),
                standardsLabel: Option.none(),
                namesActsSessions: true,
                namesStandardsSessions: false,
                namesLearnerActsSession: false,
                namesLearnerStandardsSession: false,
                learnerHasSession: true,
              }),
          }),
        ),
      ),
    )
  })
})
