import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { QuestionReferencePosition } from '@inzpro/domain/modules/learning-content/question-reference'
import { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect } from 'effect'
import * as Learners from '~backend/modules/preparation/testing/Learners.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as Editors from '../testing/Editors.js'

integration('LinkedQuestionsHandlers', shared => {
  shared.layer(Editors.editingRuntime)(it => {
    it.effect('lists and counts the published questions citing a unit', () =>
      Effect.gen(function* () {
        const editor = yield* Editors.editor
        const learner = yield* Learners.onboardedLearner()
        const { documentId, editionId, code } = yield* Editors.citedUnit(learner.pathId)

        const reference = {
          documentId,
          address: Editors.citedAddress,
          page: null,
          kind: 'direct_basis',
          isCritical: true,
        } as const

        const created = yield* editor.client.WrittenDrafts.CreateWrittenQuestion({
          payload: {
            documentId,
            classification: Editors.classificationFor(learner.pathId),
            ...Editors.writtenContent('Pytanie cytujące artykuł'),
            references: [reference],
          },
        })

        const params = { questionId: created.questionId, revisionId: created.revisionId }

        yield* editor.client.WrittenQuestionEditing.VerifyWrittenDraft({
          params,
          payload: {
            version: created.version,
            verification: {
              kind: 'sources',
              references: [
                {
                  position: QuestionReferencePosition.make(1),
                  editionId,
                  reasoning: 'Sprawdzone z tekstem.',
                },
              ],
            },
          },
        })
        yield* editor.client.WrittenDrafts.PublishWrittenDraft({
          params,
          payload: { version: created.version, changeKind: null },
        })

        const listed = yield* learner.client.LinkedQuestions.GetLinkedWrittenQuestions({
          params: { qualificationPathId: learner.pathId, code },
          query: { address: Editors.citedAddress, limit: PageLimit.make(10) },
        })

        const oral = yield* learner.client.LinkedQuestions.GetLinkedOralQuestions({
          params: { qualificationPathId: learner.pathId, code },
          query: { address: Editors.citedAddress, limit: PageLimit.make(10) },
        })

        const counts = yield* learner.client.LinkedQuestions.GetDocumentQuestionCounts({
          params: { qualificationPathId: learner.pathId, code },
          query: {},
        })

        expect(listed.data).toMatchObject([{ questionId: created.questionId }])
        expect(oral.data).toEqual([])
        expect(counts.units).toMatchObject([{ address: Editors.citedAddress }])
      }),
    )

    it.effect('refuses another path and an unknown document', () =>
      Effect.gen(function* () {
        const learner = yield* Learners.onboardedLearner()
        const other = yield* Learners.onboardedLearner(Learners.configuration(2))
        const code = ReferenceDocumentCode.make('unknown-document')

        const denied = yield* Effect.flip(
          learner.client.LinkedQuestions.GetDocumentQuestionCounts({
            params: { qualificationPathId: other.pathId, code },
            query: {},
          }),
        )

        const unknown = yield* Effect.flip(
          learner.client.LinkedQuestions.GetDocumentQuestionCounts({
            params: { qualificationPathId: learner.pathId, code },
            query: {},
          }),
        )

        expect(denied._tag).toBe('PathAccessDenied')
        expect(unknown._tag).toBe('ReferenceDocumentNotFound')
      }),
    )
  })
})
