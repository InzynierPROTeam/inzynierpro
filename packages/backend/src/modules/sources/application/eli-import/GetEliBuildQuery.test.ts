import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { eliBuild, report as eliReport } from '../../testing/EliSamples.js'
import { buildId, editionId, otherEditionId, sourceEdition } from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { EliBuildBacklogReader } from '../ports/EliBuildBacklogReader.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as GetEliBuildQuery from './GetEliBuildQuery.js'

describe('GetEliBuildQuery', () => {
  it.effect.each([
    { situation: 'a stored one', refused: false, stored: true, result: 'found' },
    { situation: 'a missing one', refused: false, stored: false, result: 'EliBuildNotFound' },
    { situation: 'a stranger', refused: true, stored: true, result: 'StaffPermissionMissing' },
  ])('answers for $situation', ({ refused, stored, result }) => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const found = yield* GetEliBuildQuery.execute({
        actorId: SourceUploadStubs.manager,
        buildId,
      }).pipe(
        Effect.as('found'),
        Effect.catch(error => Effect.succeed(error._tag)),
      )

      expect(found).toBe(result)
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          SourceUploadStubs.staffServices(journal, { refusedAtOnce: refused }),
          Layer.mock(EliBuildReader, {
            find: () => Effect.succeed(stored ? Option.some(eliBuild()) : Option.none()),
          }),
          Layer.mock(EliBuildBacklogReader, { isQueued: () => Effect.succeed(true) }),
          Layer.mock(SourceReader, {}),
        ),
      ),
    )
  })

  it.effect.each([
    { situation: 'still exists', stored: true },
    { situation: 'was discarded', stored: false },
  ])('keeps the comparison only while the compared edition $situation', ({ stored }) => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const found = yield* GetEliBuildQuery.execute({
        actorId: SourceUploadStubs.manager,
        buildId,
      })

      expect(found).toMatchObject({
        report: {
          comparison: stored ? Option.some({ previousEditionId: editionId }) : Option.none(),
        },
      })
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          SourceUploadStubs.staffServices(journal),
          Layer.mock(EliBuildReader, {
            find: () =>
              Effect.succeedSome(
                eliBuild({
                  editionId: Option.some(otherEditionId),
                  report: Option.some(
                    eliReport({
                      comparison: Option.some({
                        previousEditionId: editionId,
                        added: [],
                        changed: [],
                        removed: [],
                      }),
                    }),
                  ),
                }),
              ),
          }),
          Layer.mock(EliBuildBacklogReader, {}),
          Layer.mock(SourceReader, {
            edition: () => (stored ? Effect.succeedSome(sourceEdition()) : Effect.succeedNone),
          }),
        ),
      ),
    )
  })
})
