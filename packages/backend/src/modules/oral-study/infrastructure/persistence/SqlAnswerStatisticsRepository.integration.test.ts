import { expect } from '@effect/vitest'
import { DateTime, Effect } from 'effect'
import { studyDayOf } from '~backend/modules/learning/public.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { addOralExamCheck } from '~backend/testing/OralExamContent.js'
import {
  checkStatisticsOf,
  selfAssessmentStatisticsOf,
} from '~backend/testing/OralStudyStatements.js'
import { integration } from '~backend/testing/SharedApi.js'

import { AnswerStatisticsRepository } from '../../application/ports/AnswerStatisticsRepository.js'
import { material } from '../../testing/StudyLearner.js'

integration('SqlAnswerStatisticsRepository', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('counts assessments and checks per day', () =>
      Effect.gen(function* () {
        const { questions } = yield* material(1)
        const answerStatisticsRepository = yield* AnswerStatisticsRepository
        const [question] = questions
        const check = yield* addOralExamCheck(question!)
        const studyDay = studyDayOf(yield* DateTime.now).start

        for (const isCorrect of [true, false, true]) {
          yield* answerStatisticsRepository.recordAssessment({
            oralRevisionId: question!.revisionId,
            selfAssessment: isCorrect ? 'easy' : 'hard',
            studyDay,
          })
          yield* answerStatisticsRepository.recordCheck({
            knowledgeCheckRevisionId: check.revisionId,
            isCorrect,
            studyDay,
          })
        }

        expect(yield* selfAssessmentStatisticsOf(question!.revisionId)).toMatchObject([
          { selfAssessment: 'easy', assessmentCount: 2, studyDay },
          { selfAssessment: 'hard', assessmentCount: 1, studyDay },
        ])
        expect(yield* checkStatisticsOf(check.revisionId)).toMatchObject([
          { answerCount: 3, correctCount: 2, studyDay },
        ])
      }),
    )
  })
})
