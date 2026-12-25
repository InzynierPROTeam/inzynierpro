import { expect } from '@effect/vitest'
import { cosmeticChange } from '@inzpro/domain/modules/learning-content/question-revision'
import { Effect } from 'effect'
import * as Editors from '~backend/modules/learning-content/testing/Editors.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import {
  publishOralExamRevision,
  withdrawOralExamQuestion,
} from '~backend/testing/OralExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as StudyLearner from './StudyLearner.js'

const finished = Effect.gen(function* () {
  const { learner, categoryId, questions } = yield* StudyLearner.studyLearner(1)
  const session = yield* learner.start(categoryId)

  yield* learner.assess(session.id, 1)
  yield* learner.end(session.id)

  return { learner, sessionId: session.id, question: questions[0]! }
})

const publishCheck = Effect.fnUntraced(function* (question: {
  readonly id: StudyLearner.StudyNeighbour['questions'][number]['id']
  readonly revisionId: StudyLearner.StudyNeighbour['questions'][number]['revisionId']
}) {
  const { client } = yield* Editors.editor

  const check = yield* client.KnowledgeCheckDrafts.CreateKnowledgeCheck({
    params: { questionId: question.id },
    payload: {
      format: 'true_false',
      prompt: 'Czy to prawda?',
      correctAnswer: false,
      explanation: Editors.oralContent('Wyjaśnienie.').body,
    },
  })

  const publish = client.KnowledgeCheckDrafts.PublishKnowledgeCheckDraft({
    params: {
      questionId: question.id,
      checkId: check.checkId,
      revisionId: check.revisionId,
    },
    payload: { version: check.version, oralRevisionId: question.revisionId },
  })

  const withdraw = client.KnowledgeCheckDrafts.WithdrawKnowledgeCheckRevision({
    params: {
      questionId: question.id,
      checkId: check.checkId,
      revisionId: check.revisionId,
    },
    payload: { reason: 'Test-only withdrawal reason' },
  })

  return { publish, withdraw }
})

integration('published knowledge checks in the oral mini-quiz', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('offers a check once it is published, not while it is a draft', () =>
      Effect.gen(function* () {
        const { learner, sessionId, question } = yield* finished
        const check = yield* publishCheck(question)
        const offered = Effect.map(learner.quiz(sessionId), state => state!.availableFormats)

        expect(yield* offered).toEqual([])

        yield* check.publish

        expect(yield* offered).toEqual(['true_false'])
      }),
    )

    it.effect('offers no new quiz from a withdrawn check or withdrawn current wording', () =>
      Effect.gen(function* () {
        const withdrawnCheck = yield* finished
        const withdrawnWording = yield* finished

        const offeredTo = ({ learner, sessionId }: typeof withdrawnCheck) =>
          Effect.map(learner.quiz(sessionId), state => state!.availableFormats)

        const check = yield* publishCheck(withdrawnCheck.question)
        const other = yield* publishCheck(withdrawnWording.question)

        yield* check.publish
        yield* other.publish

        expect(yield* offeredTo(withdrawnCheck)).toEqual(['true_false'])
        expect(yield* offeredTo(withdrawnWording)).toEqual(['true_false'])

        const reworded = yield* publishOralExamRevision(
          withdrawnWording.question.id,
          cosmeticChange,
        )

        yield* check.withdraw
        yield* withdrawOralExamQuestion(reworded.revisionId)

        expect(yield* offeredTo(withdrawnCheck)).toEqual([])
        expect(yield* offeredTo(withdrawnWording)).toEqual([])
      }),
    )

    it.effect('refuses an answer to a check withdrawn after the quiz was drawn', () =>
      Effect.gen(function* () {
        const { learner, sessionId, question } = yield* finished
        const check = yield* publishCheck(question)

        yield* check.publish
        yield* learner.startQuiz(sessionId, ['true_false'])

        const drawn = (yield* learner.checks(sessionId))!.data[0]!

        yield* check.withdraw

        expect((yield* learner.checks(sessionId))!.data).toMatchObject([
          { isWithdrawn: true, result: null },
        ])
        expect(
          yield* StudyLearner.refusalOf(
            learner.answerCheck(sessionId, drawn.position, [drawn.options[0]!.id]),
          ),
        ).toBe('OralQuizCheckWithdrawn')
        expect((yield* learner.quiz(sessionId))!.quiz).toMatchObject({
          checkCount: 1,
          answerableCount: 0,
          answeredCount: 0,
          isCompleted: true,
        })
      }),
    )
  })
})
