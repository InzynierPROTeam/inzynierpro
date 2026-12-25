import { expect } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'

import { QuestionReferenceReader } from '../../application/ports/QuestionReferenceReader.js'
import * as Editors from '../../testing/Editors.js'
import * as PublishedQuestions from '../../testing/PublishedQuestions.js'
import * as SqlQuestionReferenceReader from './SqlQuestionReferenceReader.js'

const subjects = SqlQuestionReferenceReader.layer.pipe(Layer.provideMerge(Editors.editingRuntime))

integration('SqlQuestionReferenceReader', shared => {
  shared.layer(subjects)(it => {
    it.effect('reads the references of each asked revision', () =>
      Effect.gen(function* () {
        const questionReferenceReader = yield* QuestionReferenceReader
        const { pathId, written, oral } = yield* PublishedQuestions.citingQuestions

        const writtenReferences = yield* questionReferenceReader.writtenRevisionReferences(pathId, [
          written.revisionId,
        ])

        const oralReferences = yield* questionReferenceReader.oralRevisionReferences(pathId, [
          oral.revisionId,
        ])

        expect([...writtenReferences.keys()]).toEqual([written.revisionId])
        expect(writtenReferences.get(written.revisionId)).toHaveLength(1)
        expect(oralReferences.get(oral.revisionId)).toHaveLength(1)
      }),
    )

    it.effect('quotes an edition only while its full content may be shown', () =>
      Effect.gen(function* () {
        const questionReferenceReader = yield* QuestionReferenceReader
        const { pathId, editionId, written } = yield* PublishedQuestions.citingQuestions

        const read = questionReferenceReader
          .writtenRevisionReferences(pathId, [written.revisionId])
          .pipe(Effect.map(references => references.get(written.revisionId)!))

        const licensed = yield* read

        yield* SourceFixtures.limitEditionToMetadata(editionId)

        const restricted = yield* read

        expect(licensed[0]!.siblingOrderedSections).not.toEqual([])
        expect(restricted).toMatchObject([{ siblingOrderedSections: [] }])
      }),
    )
  })
})
