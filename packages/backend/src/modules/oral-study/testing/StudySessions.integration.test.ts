import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { OralSubcategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { substantiveChange } from '@inzpro/domain/modules/learning-content/question-revision'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect } from 'effect'
import * as Editors from '~backend/modules/learning-content/testing/Editors.js'
import { groupOralQuestion, ungroupOralQuestion } from '~backend/testing/ContentRuleStatements.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import {
  addOralExamCategory,
  addOralExamCheck,
  addOralExamQuestion,
  withdrawOralExamQuestion,
} from '~backend/testing/OralExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { atDay, refusalOf, studyLearner } from './StudyLearner.js'

integration('oral study sessions', shared => {
  shared.layer(examRuntime)(it => {
    it.effect(
      'shares coverage, goals, reviews and quiz eligibility when a question moves out of a child',
      () =>
        Effect.gen(function* () {
          const { learner, categoryId, questions } = yield* studyLearner(2)
          const question = questions[1]!
          const group = OralSubcategoryId.make(yield* groupOralQuestion(question.id))
          yield* addOralExamCheck(question)
          expect(yield* learner.preview({ categoryId })).toMatchObject({
            category: { availableQuestionCount: 2 },
            groups: [
              {
                id: group,
                name: 'Foundations',
                availableQuestionCount: 1,
                completedQuestionCount: 0,
              },
              { id: 'remaining', name: null, availableQuestionCount: 1 },
            ],
          })

          const start = (scope: OralSubcategoryId | 'remaining') =>
            learner.study.StartOralSession({
              params: learner.path,
              payload: { categoryId, group: scope, questionCount: QuestionCount.make(1) },
            })

          expect(yield* refusalOf(start(OralSubcategoryId.make(categoryId)))).toBe(
            'StaleSessionPreview',
          )
          const { id } = yield* start(group)
          expect(yield* refusalOf(start('remaining'))).toBe('OralSessionAlreadyStarted')
          yield* learner.assess(id, 1, 'hard')
          expect((yield* learner.preview({ categoryId }))!.groups[0]!.completedQuestionCount).toBe(
            1,
          )
          yield* ungroupOralQuestion(question.id)
          expect(yield* learner.question(id, 1)).toMatchObject({ questionId: question.id })
          expect(yield* learner.preview({ categoryId })).toMatchObject({
            category: { completedQuestionCount: 1 },
            groups: [],
          })
          expect(yield* learner.plan()).toMatchObject({ completedQuestionCount: 1 })
          yield* learner.end(id)
          expect(yield* learner.quiz(id)).toMatchObject({ availableFormats: ['single_choice'] })
          yield* atDay(60)
          expect(yield* learner.reviewPreview(categoryId)).toMatchObject({ dueQuestionCount: 1 })
        }),
    )

    it.effect('starts from the preview, is assessed to the end and summarised', () =>
      Effect.gen(function* () {
        const { learner, categoryId } = yield* studyLearner(2)

        expect(yield* learner.preview({ categoryId })).toMatchObject({
          category: { id: categoryId, availableQuestionCount: 2, completedQuestionCount: 0 },
          settings: { canChangeQuestionCount: false, defaultQuestionCount: 2 },
          reportedInMyChamberQuestionCount: null,
        })

        const { id } = yield* learner.start(categoryId)
        const assessed = yield* learner.assess(id, 1, 'medium')

        expect(assessed.question.selfAssessment).toMatchObject({ value: 'medium' })
        expect(assessed.session).toMatchObject({
          status: 'active',
          progress: { answered: 1, total: 2 },
        })
        expect(yield* learner.latest(categoryId)).toEqual(assessed.session)
        expect(yield* learner.summary(id)).toBeNull()

        yield* learner.assess(id, 2, 'hard')

        expect((yield* learner.end(id)).session.status).toBe('ended')
        expect(yield* learner.summary(id)).toMatchObject({
          result: { hard: 1, medium: 1, easy: 0 },
        })

        const first = yield* learner.results(id, { limit: PageLimit.make(1) })

        const rest = yield* learner.results(id, {
          limit: PageLimit.make(1),
          cursor: first.meta.hasMore ? first.meta.nextCursor : undefined,
        })

        expect([...first.data, ...rest.data]).toMatchObject([
          { position: 1, selfAssessment: 'medium' },
          { position: 2, selfAssessment: 'hard' },
        ])
      }),
    )

    it.effect('returns the stored assessment on a retry and refuses another one', () =>
      Effect.gen(function* () {
        const { learner, categoryId } = yield* studyLearner(2)
        const { id } = yield* learner.start(categoryId)
        const first = yield* learner.assess(id, 1, 'easy')
        const retried = yield* learner.assess(id, 1, 'easy')

        expect(retried.awardedXp).toBe(0)
        expect(retried.question).toEqual(first.question)
        expect(yield* refusalOf(learner.assess(id, 1, 'hard'))).toBe(
          'OralSelfAssessmentAlreadySubmitted',
        )

        yield* learner.end(id)

        expect(yield* refusalOf(learner.assess(id, 2))).toBe('StudySessionEnded')
      }),
    )

    it.effect('takes no assessment of a withdrawn question and keeps ended results', () =>
      Effect.gen(function* () {
        const { learner, categoryId } = yield* studyLearner(3)
        const { id } = yield* learner.start(categoryId)
        const [first, second, third] = yield* learner.questions(id, 3)

        yield* learner.assess(id, 1)
        yield* withdrawOralExamQuestion(second!.oralRevisionId)

        expect((yield* learner.question(id, 2))!.isWithdrawn).toBe(true)
        expect(yield* refusalOf(learner.assess(id, 2))).toBe('SessionQuestionWithdrawn')
        expect((yield* learner.latest(categoryId))!.progress.skipped).toBe(1)

        expect((yield* learner.end(id)).session.progress.skipped).toBe(1)

        const summary = yield* learner.summary(id)
        const results = yield* learner.results(id)

        expect(results.data.map(result => result.isWithdrawn)).toEqual([false, true, false])

        yield* withdrawOralExamQuestion(first!.oralRevisionId)
        yield* withdrawOralExamQuestion(third!.oralRevisionId)

        expect(yield* learner.summary(id)).toEqual(summary)
        expect(yield* learner.results(id)).toEqual(results)
      }),
    )

    it.effect('keeps its pinned revisions and new sessions use the published ones', () =>
      Effect.gen(function* () {
        const { learner, categoryId, questions, pathId } = yield* studyLearner(2)
        const { id } = yield* learner.start(categoryId)
        const { client } = yield* Editors.editor
        const questionId = questions[1]!.id
        const draft = yield* client.OralDrafts.OpenOralDraft({ params: { questionId }, query: {} })
        const params = { questionId, revisionId: draft.revisionId }
        const expansion = Editors.oralContent('Szczegóły odpowiedzi').body

        const revised = yield* client.OralQuestionEditing.SaveOralDraft({
          params,
          payload: {
            version: draft.version,
            ...Editors.oralContent('Nowa treść'),
            expansion,
            classification: {
              difficulty: 3,
              importance: [{ pathId, importance: 'core' }],
              drawing: true,
              experience: false,
              calculation: false,
            },
          },
        })

        yield* client.OralQuestionEditing.VerifyOralDraft({
          params,
          payload: {
            noChecksReason: 'Pytanie opisowe.',
            version: revised.version,
            verification: Editors.expertCheck,
          },
        })
        yield* client.OralDrafts.PublishOralDraft({
          params,
          payload: { version: revised.version, changeKind: substantiveChange },
        })
        expect((yield* learner.question(id, 2))!.expansion).toBeNull()

        expect((yield* learner.question(id, 2))!.oralRevisionId).toBe(questions[1]!.revisionId)

        yield* learner.end(id)
        yield* atDay(1)

        const next = yield* learner.start(categoryId)

        const current = yield* learner.question(next.id, 1)
        expect(current).toMatchObject({
          oralRevisionId: revised.revisionId,
          expansion: { content: expansion },
        })
        expect(current).not.toHaveProperty('classification')
        expect((yield* learner.latest(categoryId))!.id).toBe(next.id)
      }),
    )

    it.effect('returns the session worked on last across categories', () =>
      Effect.gen(function* () {
        const { learner, pathId, categoryId } = yield* studyLearner(2)
        const laterCategoryId = yield* addOralExamCategory()

        yield* addOralExamQuestion(pathId, laterCategoryId, 1)

        const older = yield* learner.start(categoryId)
        const newer = yield* learner.start(laterCategoryId)

        expect((yield* learner.latest())!.id).toBe(newer.id)

        yield* learner.assess(older.id, 1)

        expect((yield* learner.latest())!.id).toBe(older.id)
      }),
    )

    it.effect('stays private to its owner', () =>
      Effect.gen(function* () {
        const owner = yield* studyLearner(1)
        const stranger = yield* studyLearner(1)
        const { id } = yield* owner.learner.start(owner.categoryId)

        expect(yield* stranger.learner.read(id)).toBeNull()
        expect(yield* stranger.learner.question(id, 1)).toBeNull()
        expect(yield* refusalOf(stranger.learner.end(id))).toBe('StudySessionNotFound')
      }),
    )
  })
})
