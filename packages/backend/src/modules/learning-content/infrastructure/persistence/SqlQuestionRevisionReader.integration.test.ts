import { expect } from '@effect/vitest'
import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { Effect, Layer } from 'effect'
import { otherExamConfiguration, pathOf } from '~backend/testing/ExamContent.js'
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
        const { client } = yield* Editors.editor
        const otherPathId = yield* pathOf(otherExamConfiguration)

        const revisions = [
          { kind: writtenQuestionRevision, revisionId: written.revisionId },
          { kind: oralQuestionRevision, revisionId: oral.revisionId },
        ] as const

        for (const revision of revisions) {
          expect(yield* questionRevisionReader.isPublishedOnPath(pathId, revision)).toBe(true)
          expect(yield* questionRevisionReader.isPublishedOnPath(otherPathId, revision)).toBe(false)
        }

        const { questionId } = written

        const writtenDraft = yield* client.WrittenDrafts.OpenWrittenDraft({
          params: { questionId },
          query: {},
        })

        const checkDraft = yield* client.KnowledgeCheckDrafts.CreateKnowledgeCheck({
          params: { questionId: oral.questionId },
          payload: {
            format: 'multiple_choice',
            prompt: 'Które?',
            options: ['Pierwsza', 'Druga', 'Trzecia', 'Czwarta'].map((text, index) => ({
              text,
              isCorrect: index === 0,
            })),
            explanation: Editors.oralContent('Wyjaśnienie.').body,
          },
        })

        for (const draft of [
          { kind: writtenQuestionRevision, revisionId: writtenDraft.revisionId },
          { kind: knowledgeCheckRevision, revisionId: checkDraft.revisionId },
        ] as const) {
          expect(yield* questionRevisionReader.isPublishedOnPath(pathId, draft)).toBe(false)
        }

        yield* client.KnowledgeCheckDrafts.PublishKnowledgeCheckDraft({
          params: {
            questionId: oral.questionId,
            checkId: checkDraft.checkId,
            revisionId: checkDraft.revisionId,
          },
          payload: { version: checkDraft.version, oralRevisionId: oral.revisionId },
        })

        const check = { kind: knowledgeCheckRevision, revisionId: checkDraft.revisionId } as const

        expect(yield* questionRevisionReader.isPublishedOnPath(pathId, check)).toBe(true)
        expect(yield* questionRevisionReader.isPublishedOnPath(otherPathId, check)).toBe(false)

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
