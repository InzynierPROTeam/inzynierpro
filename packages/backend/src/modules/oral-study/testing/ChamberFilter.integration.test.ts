import { expect } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { reportedInMyChamberOralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Effect } from 'effect'
import {
  groupOralQuestion,
  addRegionalEvidence,
  contentRuleStatements,
} from '~backend/testing/ContentRuleStatements.js'
import { examConfiguration, examRuntime } from '~backend/testing/ExamContent.js'
import { reportOralExamQuestion } from '~backend/testing/OralExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { atDay, refusalOf, studyLearner } from './StudyLearner.js'

const opolskaEngineers = DistrictChamberId.make('51000000-0000-7000-8000-000000000008')
const mazowieckaEngineers = DistrictChamberId.make('51000000-0000-7000-8000-000000000007')

const questionScope = reportedInMyChamberOralQuestionScope

integration('oral questions reported in my chamber', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('refuses the filter until a district chamber is chosen', () =>
      Effect.gen(function* () {
        const { learner, categoryId } = yield* studyLearner(1)

        expect(yield* refusalOf(learner.preview({ categoryId, questionScope }))).toBe(
          'DistrictChamberNotChosen',
        )
      }),
    )

    it.effect(
      'separates official pools from repeated reports and identifies the confirmed exam sitting',
      () =>
        Effect.gen(function* () {
          const { learner, questions, pathId } = yield* studyLearner(1)
          const statements = yield* contentRuleStatements
          const questionId = questions[0]!.id

          const set = yield* statements.addRecalledSet({
            pathId,
            examSessionId: examConfiguration.examSessionId,
            districtChamberId: opolskaEngineers,
          })

          yield* reportOralExamQuestion(questionId, opolskaEngineers)
          yield* addRegionalEvidence(questionId, set.id, mazowieckaEngineers)
          expect(yield* learner.details(questionId)).toMatchObject({
            reportedChambers: ['Opolska'],
            officialChambers: ['Mazowiecka'],
            latestExamSession: 'Sesja Wiosenna 2027',
          })
        }),
    )

    it.effect('limits previews, sessions and reviews to the reported questions', () =>
      Effect.gen(function* () {
        const { learner, categoryId, questions } = yield* studyLearner(2)
        const [other, reported] = questions

        const child = yield* groupOralQuestion(reported!.id)
        yield* reportOralExamQuestion(reported!.id, opolskaEngineers)
        yield* reportOralExamQuestion(other!.id, mazowieckaEngineers)
        yield* learner.client.Preparation.SetDistrictChamber({
          params: learner.path,
          payload: { districtChamberId: opolskaEngineers },
        })

        expect(yield* learner.preview({ categoryId, questionScope })).toMatchObject({
          questionScope,
          category: { availableQuestionCount: 1 },
          groups: [{ id: child, availableQuestionCount: 1 }],
          reportedInMyChamberQuestionCount: 1,
        })

        const { id } = yield* learner.study.StartOralSession({
          params: learner.path,
          payload: { categoryId, questionCount: QuestionCount.make(1), questionScope },
        })

        expect(yield* learner.question(id, 1)).toMatchObject({
          questionId: reported!.id,
          myChamberSourceKinds: ['recollection'],
        })
        expect(yield* learner.details(other!.id)).toMatchObject({ myChamberSourceKinds: [] })

        expect(yield* learner.details(reported!.id)).toMatchObject({
          reportedChambers: ['Opolska'],
          officialChambers: [],
          latestExamSession: null,
          myChamberSourceKinds: ['recollection'],
        })
        expect((yield* learner.assess(id, 1, 'hard')).question).toMatchObject({
          myChamberSourceKinds: ['recollection'],
        })

        yield* learner.client.Preparation.SetDistrictChamber({
          params: learner.path,
          payload: { districtChamberId: mazowieckaEngineers },
        })

        expect(yield* learner.details(reported!.id)).toMatchObject({ myChamberSourceKinds: [] })
        expect(yield* learner.question(id, 1)).toMatchObject({ myChamberSourceKinds: [] })
        expect(yield* learner.details(other!.id)).toMatchObject({
          myChamberSourceKinds: ['recollection'],
        })

        yield* learner.client.Preparation.SetDistrictChamber({
          params: learner.path,
          payload: { districtChamberId: opolskaEngineers },
        })
        yield* learner.end(id)

        const whole = yield* learner.start(categoryId)

        expect(yield* learner.questions(whole.id, 2)).toContainEqual(
          expect.objectContaining({ questionId: other!.id, myChamberSourceKinds: [] }),
        )

        yield* learner.assessAll(whole.id, 2)
        yield* atDay(60)

        expect(
          yield* learner.study.GetOralReviewPreview({
            params: learner.path,
            query: { questionScope },
          }),
        ).toMatchObject({
          reportedInMyChamberQuestionCount: 1,
          settings: { defaultQuestionCount: 1 },
        })
      }),
    )
  })
})
