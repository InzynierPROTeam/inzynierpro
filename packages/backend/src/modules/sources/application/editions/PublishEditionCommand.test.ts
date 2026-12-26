import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { editionId } from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { EditionPublication } from './EditionPublication.js'
import * as PublishEditionCommand from './PublishEditionCommand.js'

describe('PublishEditionCommand', () => {
  it.effect('publishes in one transaction, without the review path', () => {
    const journal = makeJournal()

    const services = Layer.mergeAll(
      journal.transaction,
      Layer.mock(EditionPublication, {
        publish: (_, id) => journal.note(`publish ${id}`).pipe(Effect.as({ id })),
      }),
    )

    return Effect.gen(function* () {
      yield* PublishEditionCommand.execute({ actorId: SourceUploadStubs.manager, editionId })

      expect(journal.entries).toEqual(['begin', `publish ${editionId}`, 'commit'])
    }).pipe(Effect.provide(services))
  })
})
