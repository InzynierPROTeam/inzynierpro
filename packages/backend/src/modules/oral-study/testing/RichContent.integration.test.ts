import { expect } from '@effect/vitest'
import { Effect } from 'effect'
import { addExamDocument, examRuntime } from '~backend/testing/ExamContent.js'
import {
  addOralExamCategory,
  addOralExamCheck,
  addOralExamImage,
  addOralExamQuestion,
  oralExamConfiguration,
} from '~backend/testing/OralExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { learnerOn, material } from './StudyLearner.js'

const anyString: unknown = expect.any(String)

const signed = ({ id }: { readonly id: string }) => [{ id, url: anyString }]

integration('the rich content of oral responses', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('signs the images and names the references of a question and its quiz', () =>
      Effect.gen(function* () {
        const { pathId } = yield* material(0)
        const categoryId = yield* addOralExamCategory()
        const documentId = yield* addExamDocument(pathId)
        const body = yield* addOralExamImage()
        const answer = yield* addOralExamImage()
        const explanation = yield* addOralExamImage()

        const question = yield* addOralExamQuestion(pathId, categoryId, 1, {
          body: body.content,
          answer: answer.content,
          referencedDocumentId: documentId,
        })

        yield* addOralExamCheck(question, 'single_choice', explanation.content)

        const learner = yield* learnerOn(pathId, oralExamConfiguration)

        const listed = yield* learner.study.GetOralCategoryQuestions({
          params: { ...learner.path, categoryId },
          query: {},
        })

        expect(listed.data[0]!.body.assets).toEqual(signed(body))

        const { id } = yield* learner.start(categoryId)
        const referenced = { references: [{ document: { code: `test-${documentId}` } }] }

        for (const shown of [
          (yield* learner.question(id, 1))!,
          (yield* learner.assess(id, 1)).question,
          (yield* learner.details(question.id))!,
        ]) {
          expect(shown).toMatchObject(referenced)
          expect(shown.body.assets).toEqual(signed(body))
          expect(shown.answer.assets).toEqual(signed(answer))
        }

        yield* learner.end(id)
        yield* learner.startQuiz(id)

        const [check] = (yield* learner.checks(id)).data

        expect(check!.result).toBeNull()

        const answered = yield* learner.answerCheck(id, check!.position, [check!.options[0]!.id])

        for (const revealed of [answered.check, (yield* learner.checks(id)).data[0]!]) {
          expect(revealed.result!.explanation.assets).toEqual(signed(explanation))
        }
      }),
    )
  })
})
