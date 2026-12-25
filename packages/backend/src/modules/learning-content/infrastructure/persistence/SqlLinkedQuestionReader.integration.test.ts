import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { Effect, Layer } from 'effect'
import { integration } from '~backend/testing/SharedApi.js'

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

        const { pathId, documentId, editionId, oral } =
          yield* PublishedQuestions.citingQuestionsOf(address)

        yield* PublishedQuestions.citingOnAnotherPath({ documentId, editionId, address })

        const document = { pathId, documentId }

        const counts = yield* linkedQuestionReader.unitQuestionCounts(document, 'oral', editionId)

        const listed = yield* linkedQuestionReader.linkedOralQuestions(
          document,
          Editors.citedAddress,
          { limit: PageLimit.make(10) },
        )

        expect(counts).toMatchObject([
          { address: Editors.citedAddress, oralQuestionCount: 1 },
          { address, oralQuestionCount: 1 },
        ])
        expect(listed.data).toMatchObject([{ questionId: oral.questionId }])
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
