import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { SyllabusNotFound } from '../../domain/syllabi/SyllabusErrors.js'
import { actId, metadata } from '../../testing/EliSamples.js'
import { sourceDocument } from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { EliClient } from '../ports/EliClient.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as LookupCitationQuery from './LookupCitationQuery.js'

const lookingUp = (citation: string) =>
  LookupCitationQuery.execute({ actorId: SourceUploadStubs.manager, citation }).pipe(
    Effect.provide(
      Layer.mergeAll(
        SourceUploadStubs.staffServices(makeJournal()),
        Layer.mock(EliClient, {
          publication: () => Effect.succeed({ metadata: metadata(), pdf: Option.none() }),
        }),
        Layer.mock(SourceReader, { byEliIdentifier: () => Effect.succeedSome(sourceDocument()) }),
      ),
    ),
  )

describe('LookupCitationQuery', () => {
  it.effect('names the act a citation points at and the document that holds it', () =>
    Effect.gen(function* () {
      const found = yield* lookingUp(actId)

      expect(found).toEqual({
        identifier: actId,
        title: metadata().title,
        document: Option.some(sourceDocument()),
      })
    }),
  )

  it.effect('knows nothing of text without a citation', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(lookingUp('Prawo budowlane'))).toEqual(new SyllabusNotFound())
    }),
  )
})
