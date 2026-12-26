import { describe, expect, it } from '@effect/vitest'
import { ByteSize } from '@inzpro/domain/modules/learning-content/content-asset'
import { DocumentPageCount } from '@inzpro/domain/modules/learning-content/document-edition'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as SourceAccessStubs from '../../testing/SourceAccessStubs.js'
import { learner, pathId, publishedDocument } from '../../testing/SourceSamples.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import * as ListPackageCandidatesQuery from './ListPackageCandidatesQuery.js'

const { edition, ...document } = publishedDocument()

describe('ListPackageCandidatesQuery', () => {
  it.effect('says of each document whether a package may hold it', () => {
    const journal = makeJournal()

    const candidate = {
      id: document.id,
      code: document.code,
      kind: document.kind,
      abbreviation: document.abbreviation,
      title: document.title,
      editionLabel: edition.label,
      textKind: edition.textKind,
      contentAvailability: edition.availability,
      downloadable: false,
      pdf: Option.some({ pageCount: DocumentPageCount.make(3), size: ByteSize.make(10) }),
    }

    return Effect.gen(function* () {
      const found = yield* ListPackageCandidatesQuery.execute({ userId: learner, pathId })

      expect(found.map(item => item.availability)).toEqual(['download_not_allowed'])
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          SourceAccessStubs.pathAccess(journal),
          Layer.mock(ReferenceDocumentReader, {
            packageDocuments: () => Effect.succeed([candidate]),
          }),
        ),
      ),
    )
  })
})
