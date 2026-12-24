import { expect } from '@effect/vitest'
import {
  oralQuestionRevision,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { Effect, Layer } from 'effect'
import { integration } from '~backend/testing/SharedApi.js'

import { QuestionRevisionReader } from '../../application/ports/QuestionRevisionReader.js'
import * as Editors from '../../testing/Editors.js'
import * as PublishedQuestions from '../../testing/PublishedQuestions.js'
import * as SqlQuestionRevisionReader from './SqlQuestionRevisionReader.js'

const subjects = SqlQuestionRevisionReader.layer.pipe(Layer.provideMerge(Editors.editingRuntime))

integration('SqlQuestionRevisionReader', shared => {
  shared.layer(subjects)(it => {
    it.effect('reads the publication and the text of the named revisions', () =>
      Effect.gen(function* () {
        const questionRevisionReader = yield* QuestionRevisionReader
        const { pathId, written, oral } = yield* PublishedQuestions.citingQuestions

        const revisions = [
          { kind: writtenQuestionRevision, revisionId: written.revisionId },
          { kind: oralQuestionRevision, revisionId: oral.revisionId },
        ] as const

        for (const revision of revisions) {
          expect(yield* questionRevisionReader.isPublishedOnPath(pathId, revision)).toBe(true)
        }

        const texts = yield* questionRevisionReader.texts(revisions)

        expect(texts).toHaveLength(2)
        expect(texts).toEqual(
          expect.arrayContaining([
            { revisionId: written.revisionId, text: 'Pytanie pisemne' },
            { revisionId: oral.revisionId, text: 'Pytanie ustne' },
          ]),
        )
      }),
    )
  })
})
