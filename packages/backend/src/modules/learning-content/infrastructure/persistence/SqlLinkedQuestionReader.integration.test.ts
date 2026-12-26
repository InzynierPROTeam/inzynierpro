import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Layer } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { section } from '~backend/modules/sources/testing/SourceSamples.js'
import * as SourceWorld from '~backend/modules/sources/testing/SourceWorld.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'

import { LinkedQuestionReader } from '../../application/ports/LinkedQuestionReader.js'
import * as Editors from '../../testing/Editors.js'
import * as PublishedQuestions from '../../testing/PublishedQuestions.js'
import * as SqlLinkedQuestionReader from './SqlLinkedQuestionReader.js'

const subjects = SqlLinkedQuestionReader.layer.pipe(Layer.provideMerge(Editors.editingRuntime))

integration('SqlLinkedQuestionReader', shared => {
  shared.layer(subjects)(it => {
    it.effect('counts and lists the questions citing a unit within the access scope', () =>
      Effect.gen(function* () {
        const linkedQuestionReader = yield* LinkedQuestionReader

        const { pathId, documentId, editionId, written, oral } =
          yield* PublishedQuestions.citingQuestions

        const document = { pathId, documentId }
        const page = { limit: PageLimit.make(10) }

        const both = yield* linkedQuestionReader.unitQuestionCounts(document, 'both', editionId)

        const oralOnly = yield* linkedQuestionReader.unitQuestionCounts(document, 'oral', editionId)

        const writtenLinked = yield* linkedQuestionReader.linkedWrittenQuestions(
          document,
          Editors.citedAddress,
          page,
        )

        const oralLinked = yield* linkedQuestionReader.linkedOralQuestions(
          document,
          Editors.citedAddress,
          page,
        )

        expect(both).toEqual([
          { address: Editors.citedAddress, writtenQuestionCount: 1, oralQuestionCount: 1 },
        ])
        expect(oralOnly).toMatchObject([{ writtenQuestionCount: 0, oralQuestionCount: 1 }])
        expect(writtenLinked.data).toMatchObject([{ questionId: written.questionId }])
        expect(oralLinked.data).toMatchObject([{ questionId: oral.questionId }])
      }),
    )

    it.effect('counts a unit by its subunits and leaves out questions of other paths', () =>
      Effect.gen(function* () {
        const linkedQuestionReader = yield* LinkedQuestionReader
        const address = Editors.citedSubunitAddress

        const { documentId, editionId } = yield* PublishedQuestions.citingQuestionsOf(address)

        const other = yield* PublishedQuestions.citingOnAnotherPath({
          documentId,
          editionId,
          address,
        })

        const document = { pathId: other.pathId, documentId }
        const page = { limit: PageLimit.make(10) }

        const counts = yield* linkedQuestionReader.unitQuestionCounts(document, 'both', editionId)

        const written = yield* linkedQuestionReader.linkedWrittenQuestions(
          document,
          Editors.citedAddress,
          page,
        )

        const oral = yield* linkedQuestionReader.linkedOralQuestions(
          document,
          Editors.citedAddress,
          page,
        )

        expect(counts).toMatchObject([
          { address: Editors.citedAddress, writtenQuestionCount: 1, oralQuestionCount: 1 },
          { address, writtenQuestionCount: 1, oralQuestionCount: 1 },
        ])
        expect(written.data).toMatchObject([{ questionId: other.written.questionId }])
        expect(oral.data).toMatchObject([{ questionId: other.oral.questionId }])
      }),
    )

    it.effect('tells a unit apart from one whose address only starts the same way', () =>
      Effect.gen(function* () {
        const linkedQuestionReader = yield* LinkedQuestionReader
        const secureRandom = yield* SecureRandom.SecureRandom
        const address = DocumentSectionAddress.make('art:10')

        const documentId = yield* SourceWorld.storedDocument(
          ReferenceDocumentCode.make(`cited-${yield* secureRandom.uuidV7()}`),
        )

        const editionId = yield* SourceWorld.storedEdition(documentId, {
          availability: 'full_content',
        })

        yield* SourceWorld.storedSections(editionId, [
          section(Editors.citedAddress),
          section(address),
        ])
        yield* SourceFixtures.publishEdition(editionId)
        yield* SourceFixtures.makeCurrentEdition(documentId, editionId)

        const other = yield* PublishedQuestions.citingOnAnotherPath({
          documentId,
          editionId,
          address,
        })

        const document = { pathId: other.pathId, documentId }
        const page = { limit: PageLimit.make(10) }
        const { citedAddress } = Editors

        const counts = yield* linkedQuestionReader.unitQuestionCounts(document, 'both', editionId)

        expect(counts.map(unit => unit.address)).toEqual([address])
        expect(
          (yield* linkedQuestionReader.linkedWrittenQuestions(document, citedAddress, page)).data,
        ).toEqual([])
        expect(
          (yield* linkedQuestionReader.linkedOralQuestions(document, citedAddress, page)).data,
        ).toEqual([])
      }),
    )

    it.effect('leaves out questions that were never published', () =>
      Effect.gen(function* () {
        const linkedQuestionReader = yield* LinkedQuestionReader
        const { client } = yield* Editors.editor

        const { pathId, documentId, editionId, written, oral } =
          yield* PublishedQuestions.citingQuestions

        const categoryId = yield* Editors.oralCategoryOn(pathId)

        const references = [
          {
            documentId,
            address: Editors.citedAddress,
            page: null,
            kind: 'direct_basis',
            isCritical: true,
          },
        ] as const

        yield* client.WrittenDrafts.CreateWrittenQuestion({
          payload: { documentId, ...Editors.writtenContent('Szkic pisemny'), references },
        })
        yield* client.OralDrafts.CreateOralQuestion({
          payload: { categoryId, ...Editors.oralContent('Szkic ustny'), references },
        })

        const document = { pathId, documentId }
        const page = { limit: PageLimit.make(10) }
        const { citedAddress } = Editors

        expect(yield* linkedQuestionReader.unitQuestionCounts(document, 'both', editionId)).toEqual(
          [{ address: citedAddress, writtenQuestionCount: 1, oralQuestionCount: 1 }],
        )
        expect(
          (yield* linkedQuestionReader.linkedWrittenQuestions(document, citedAddress, page)).data,
        ).toMatchObject([{ questionId: written.questionId }])
        expect(
          (yield* linkedQuestionReader.linkedOralQuestions(document, citedAddress, page)).data,
        ).toMatchObject([{ questionId: oral.questionId }])
      }),
    )

    it.effect('leaves withdrawn revisions out of the lists and counts', () =>
      Effect.gen(function* () {
        const linkedQuestionReader = yield* LinkedQuestionReader
        const { client } = yield* Editors.editor

        const { pathId, documentId, editionId, written, oral } =
          yield* PublishedQuestions.citingQuestions

        const payload = { reason: 'Nieaktualne' }

        yield* client.WrittenQuestionEditing.WithdrawWrittenRevision({
          params: { questionId: written.questionId, revisionId: written.revisionId },
          payload,
        })
        yield* client.OralQuestionEditing.WithdrawOralRevision({
          params: { questionId: oral.questionId, revisionId: oral.revisionId },
          payload,
        })

        const document = { pathId, documentId }
        const page = { limit: PageLimit.make(10) }
        const { citedAddress } = Editors

        const counts = yield* linkedQuestionReader.unitQuestionCounts(document, 'both', editionId)

        expect(counts).toEqual([])
        expect(
          (yield* linkedQuestionReader.linkedWrittenQuestions(document, citedAddress, page)).data,
        ).toEqual([])
        expect(
          (yield* linkedQuestionReader.linkedOralQuestions(document, citedAddress, page)).data,
        ).toEqual([])
      }),
    )
  })
})
