import { expect } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { integration } from '~backend/testing/SharedApi.js'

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
  })
})
