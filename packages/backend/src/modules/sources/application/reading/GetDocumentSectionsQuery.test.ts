import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as SourceAccessStubs from '../../testing/SourceAccessStubs.js'
import { learner, pathId, publishedDocument, section } from '../../testing/SourceSamples.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import { ReferenceDocuments } from '../ReferenceDocuments.js'
import * as GetDocumentSectionsQuery from './GetDocumentSectionsQuery.js'

const sections = [section('art:1'), section('art:1/pkt:1', { parent: 'art:1' }), section('art:2')]

describe('GetDocumentSectionsQuery', () => {
  it.effect('reads the text of an open path in document order', () => {
    const journal = makeJournal()

    const services = Layer.mergeAll(
      SourceAccessStubs.pathAccess(journal),
      Layer.mock(ReferenceDocuments, {
        requireFullContent: () => Effect.succeed(publishedDocument()),
      }),
      Layer.mock(ReferenceDocumentReader, {
        siblingOrderedEditionSections: () =>
          Effect.succeed(sections.toSorted((a, b) => a.address.length - b.address.length)),
      }),
    )

    return Effect.gen(function* () {
      const found = yield* GetDocumentSectionsQuery.execute({
        userId: learner,
        pathId,
        code: publishedDocument().code,
        editionId: Option.none(),
      })

      expect(found).toEqual(sections)
      expect(journal.entries).toHaveLength(1)
    }).pipe(Effect.provide(services))
  })
})
